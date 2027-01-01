import { ErrorTriggerHandler } from '../Handlers/ErrorTriggerHandler.js';
import { ScheduleHandler } from '../Handlers/ScheduleHandler.js';
import { ProcessStatus, StopReason } from '../Schemas/index.js';
import { ScheduleRules } from '../Trigger/ScheduleRules.js';
import { TriggerFilter } from '../Handlers/TriggerFilter.js';
export class ProcessTriggers {
    _start;
    _logger;
    _now;
    static SOURCE_SCHEDULE = 'schedule';
    static SOURCE_ERROR = 'error';
    _workflows = new Map();
    _versions = new Map();
    constructor(_start, _logger, _now = Date.now) {
        this._start = _start;
        this._logger = _logger;
        this._now = _now;
    }
    register(definition) {
        const known = this._versions.get(definition.id);
        if (known !== undefined && definition.version < known) {
            return false;
        }
        const now = this._now();
        const list = [];
        for (const entry of definition.entries) {
            if (entry.type !== ScheduleHandler.TYPE && entry.type !== ErrorTriggerHandler.TYPE) {
                continue;
            }
            const item = {
                workflow: definition.id,
                version: definition.version,
                entry: entry.id,
                type: entry.type,
                tenant: definition.tenant ?? null,
                next: null,
                config: entry.config
            };
            if (entry.type === ScheduleHandler.TYPE) {
                item.next = ScheduleRules.next(entry.config, now);
            }
            list.push(item);
        }
        this._versions.set(definition.id, definition.version);
        if (list.length === 0) {
            this._workflows.delete(definition.id);
        }
        else {
            this._workflows.set(definition.id, list);
        }
        return true;
    }
    unregister(workflowId) {
        this._workflows.delete(workflowId);
        this._versions.delete(workflowId);
    }
    list() {
        return [...this._workflows.values()].flat().map((t) => ({
            workflow: t.workflow,
            version: t.version,
            entry: t.entry,
            type: t.type,
            tenant: t.tenant,
            next: t.next
        }));
    }
    async tick(now = this._now()) {
        let started = 0;
        for (const trigger of [...this._workflows.values()].flat()) {
            if (trigger.type !== ScheduleHandler.TYPE || trigger.next === null || trigger.next > now) {
                continue;
            }
            const config = trigger.config;
            const at = trigger.next;
            const params = { ...config.params ?? {}, schedule: { at: at } };
            trigger.next = ScheduleRules.next(config, now);
            if (!TriggerFilter.matches(config.filter, params)) {
                this._logger.fine(`schedule ${trigger.workflow}/${trigger.entry}: filtered`);
                continue;
            }
            try {
                await this._start(trigger.workflow, {
                    version: trigger.version,
                    start: trigger.entry,
                    params: params,
                    tenant: trigger.tenant,
                    triggerSource: ProcessTriggers.SOURCE_SCHEDULE
                });
                started++;
            }
            catch (e) {
                this._logger.warning(`schedule ${trigger.workflow}/${trigger.entry} not started: ${String(e)}`);
            }
        }
        return started;
    }
    async failed(state) {
        if (state.status !== ProcessStatus.failed) {
            return 0;
        }
        const failedToken = state.tokens.find((t) => t.stop?.reason === StopReason.error) ?? state.tokens.find((t) => t.stop !== null);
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
            if (trigger.type !== ErrorTriggerHandler.TYPE || trigger.workflow === state.workflow ||
                (trigger.tenant !== null && trigger.tenant !== state.tenant)) {
                continue;
            }
            const config = trigger.config;
            const only = config.workflows ?? [];
            const params = { [ErrorTriggerHandler.FAILED]: failed };
            if ((only.length > 0 && !only.includes(state.workflow)) || !TriggerFilter.matches(config.filter, params)) {
                continue;
            }
            try {
                await this._start(trigger.workflow, {
                    version: trigger.version,
                    start: trigger.entry,
                    params: params,
                    tenant: trigger.tenant,
                    triggerSource: ProcessTriggers.SOURCE_ERROR
                });
                started++;
            }
            catch (e) {
                this._logger.warning(`error trigger ${trigger.workflow}/${trigger.entry} not started: ${String(e)}`);
            }
        }
        return started;
    }
}
//# sourceMappingURL=ProcessTriggers.js.map