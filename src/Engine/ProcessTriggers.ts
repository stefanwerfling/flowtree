// New: fires the trigger entries Schedule and ErrorTrigger (E1 of docs/entries-roadmap.md)
import type {Logger} from '../Core/Logger/Logger.js';
import {ErrorTriggerHandler} from '../Handlers/ErrorTriggerHandler.js';
import {ScheduleHandler} from '../Handlers/ScheduleHandler.js';
import type {CreateOptions} from '../Runtime/RuntimeOptions.js';
import {
    type ErrorTriggerConfig,
    type ProcessState,
    ProcessStatus,
    type ScheduleConfig,
    StopReason,
    type WorkflowDefinition
} from '../Schemas/index.js';
import {ScheduleRules} from '../Trigger/ScheduleRules.js';
import {TriggerFilter} from '../Handlers/TriggerFilter.js';

/**
 * A trigger entry of a workflow.
 */
export type TriggerInfo = {
    workflow: string;
    version: number;
    entry: string;
    type: string;
    tenant: string | null;

    /**
     * Next run of a Schedule (Unix ms), null: none.
     */
    next: number | null;
};

/**
 * Starts a process (ProcessEngine.start()).
 */
export type TriggerStart = (workflowId: string, options: CreateOptions) => Promise<ProcessState>;

/**
 * Trigger of one workflow version.
 */
type Registered = TriggerInfo & {config: Record<string, unknown>;};

/**
 * ProcessTriggers - the trigger entries of the latest workflow versions: Schedule (tick() starts the due ones, a run
 * missed while nothing ticked is not repeated) and ErrorTrigger (failed() starts them for a failed process of another
 * workflow of the same tenant). Other hosts fire their own triggers (e.g. the Webhook of flowtree-node). Only the latest version of a
 * workflow counts; register() with an older one is ignored.
 */
export class ProcessTriggers {

    /**
     * Trigger source of a Schedule start.
     */
    public static readonly SOURCE_SCHEDULE = 'schedule';

    /**
     * Trigger source of an ErrorTrigger start.
     */
    public static readonly SOURCE_ERROR = 'error';

    /**
     * Triggers per workflow.
     * @protected
     */
    protected _workflows: Map<string, Registered[]> = new Map();

    /**
     * Known version per workflow.
     * @protected
     */
    protected _versions: Map<string, number> = new Map();

    /**
     * Constructor.
     * @param {TriggerStart} _start
     * @param {Logger} _logger
     * @param {() => number} _now
     */
    public constructor(
        protected readonly _start: TriggerStart,
        protected readonly _logger: Logger,
        protected readonly _now: () => number = Date.now
    ) {
    }

    /**
     * Take the triggers of a workflow version (replaces those of an older version).
     * @param {WorkflowDefinition} definition
     * @returns {boolean} false: an older version than the known one
     */
    public register(definition: WorkflowDefinition): boolean {
        const known = this._versions.get(definition.id);

        if (known !== undefined && definition.version < known) {
            return false;
        }

        const now = this._now();
        const list: Registered[] = [];

        for (const entry of definition.entries) {
            if (entry.type !== ScheduleHandler.TYPE && entry.type !== ErrorTriggerHandler.TYPE) {
                continue;
            }

            const item: Registered = {
                workflow: definition.id,
                version: definition.version,
                entry: entry.id,
                type: entry.type,
                tenant: definition.tenant ?? null,
                next: null,
                config: entry.config
            };

            if (entry.type === ScheduleHandler.TYPE) {
                item.next = ScheduleRules.next(entry.config as ScheduleConfig, now);
            }

            list.push(item);
        }

        this._versions.set(definition.id, definition.version);

        if (list.length === 0) {
            this._workflows.delete(definition.id);
        } else {
            this._workflows.set(definition.id, list);
        }

        return true;
    }

    /**
     * Forget a workflow.
     * @param {string} workflowId
     */
    public unregister(workflowId: string): void {
        this._workflows.delete(workflowId);
        this._versions.delete(workflowId);
    }

    /**
     * Known triggers.
     * @returns {TriggerInfo[]}
     */
    public list(): TriggerInfo[] {
        return [...this._workflows.values()].flat().map((t: Registered): TriggerInfo => ({
            workflow: t.workflow,
            version: t.version,
            entry: t.entry,
            type: t.type,
            tenant: t.tenant,
            next: t.next
        }));
    }

    /**
     * Start the due schedules.
     * @param {number} now
     * @returns {Promise<number>} processes started
     */
    public async tick(now: number = this._now()): Promise<number> {
        let started = 0;

        for (const trigger of [...this._workflows.values()].flat()) {
            if (trigger.type !== ScheduleHandler.TYPE || trigger.next === null || trigger.next > now) {
                continue;
            }

            const config = trigger.config as ScheduleConfig;
            const at = trigger.next;
            const params = {...config.params ?? {}, schedule: {at: at}};

            // the next run after now: runs missed in between are dropped
            trigger.next = ScheduleRules.next(config, now);

            if (!TriggerFilter.matches(config.filter, params)) {
                this._logger.fine(`schedule ${trigger.workflow}/${trigger.entry}: filtered`);
                continue;
            }

            try {
                // eslint-disable-next-line no-await-in-loop
                await this._start(trigger.workflow, {
                    version: trigger.version,
                    start: trigger.entry,
                    params: params,
                    tenant: trigger.tenant,
                    triggerSource: ProcessTriggers.SOURCE_SCHEDULE
                });
                started++;
            } catch (e) {
                this._logger.warning(`schedule ${trigger.workflow}/${trigger.entry} not started: ${String(e)}`);
            }
        }

        return started;
    }

    /**
     * Start the ErrorTriggers for a failed process (not those of its own workflow).
     * @param {ProcessState} state
     * @returns {Promise<number>} processes started
     */
    public async failed(state: ProcessState): Promise<number> {
        if (state.status !== ProcessStatus.failed) {
            return 0;
        }

        const failedToken = state.tokens.find((t): boolean => t.stop?.reason === StopReason.error) ?? state.tokens.find((t): boolean => t.stop !== null);
        const stop = failedToken?.stop ?? null;
        const failed = {
            process: state.id,
            workflow: state.workflow,
            version: state.version,
            entry: failedToken?.entry ?? null,
            error: stop?.error?.message ?? stop?.message ?? null
        };
        let started = 0;

        for (const trigger of [...this._workflows.values()].flat()) {
            // not its own workflow, not another tenant (a trigger without tenant sees all)
            if (trigger.type !== ErrorTriggerHandler.TYPE || trigger.workflow === state.workflow ||
                (trigger.tenant !== null && trigger.tenant !== state.tenant)) {
                continue;
            }

            const config = trigger.config as ErrorTriggerConfig;
            const only = config.workflows ?? [];
            const params = {[ErrorTriggerHandler.FAILED]: failed};

            if ((only.length > 0 && !only.includes(state.workflow)) || !TriggerFilter.matches(config.filter, params)) {
                continue;
            }

            try {
                // eslint-disable-next-line no-await-in-loop
                await this._start(trigger.workflow, {
                    version: trigger.version,
                    start: trigger.entry,
                    params: params,
                    tenant: trigger.tenant,
                    triggerSource: ProcessTriggers.SOURCE_ERROR
                });
                started++;
            } catch (e) {
                this._logger.warning(`error trigger ${trigger.workflow}/${trigger.entry} not started: ${String(e)}`);
            }
        }

        return started;
    }

}