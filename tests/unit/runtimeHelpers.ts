// New: test fixtures of the token runtime (definitions, registries, clock)
import {
    type EdgeDefinition,
    type EntryDefinition,
    type EntryHandler,
    EntryHandlerRegistry,
    type EntrySettings,
    Ports,
    type ProcessState,
    BasicHandlers,
    type RunContext,
    Step,
    type StepResult,
    type WorkflowDefinition,
    WorkflowRuntime,
    type WorkflowSettings
} from '../../src/index.js';

/**
 * Appends the entry name to params.trail (port action).
 */
export const trailHandler: EntryHandler<Record<string, unknown>> = {
    type: 'TrailAction',
    version: 1,
    outputs: () => [{name: Ports.ACTION}],
    run: (ctx: RunContext, params: Record<string, unknown>): StepResult => {
        const trail = Array.isArray(params.trail) ? params.trail as string[] : [];

        return Step.next(Ports.ACTION, {...params, trail: [...trail, ctx.entry.name ?? ctx.entry.id]});
    }
};

/**
 * Async variant of trailHandler (waits `config.ms`, default 1).
 */
export const asyncTrailHandler: EntryHandler<{ms?: number;}> = {
    type: 'AsyncTrail',
    version: 1,
    outputs: () => [{name: Ports.ACTION}],
    run: async(ctx: RunContext, params: Record<string, unknown>, config: {ms?: number;}): Promise<StepResult> => {
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, config.ms ?? 1);
        });

        const trail = Array.isArray(params.trail) ? params.trail as string[] : [];

        return Step.next(Ports.ACTION, {...params, trail: [...trail, ctx.entry.name ?? ctx.entry.id]});
    }
};

/**
 * Port big when params.amount > config.limit, else small (the format 1 test entry GreaterThan).
 */
export const greaterThanHandler: EntryHandler<{limit?: number;}> = {
    type: 'GreaterThan',
    version: 1,
    outputs: () => [{name: 'big'}, {name: 'small'}],
    run: (_ctx: RunContext, params: Record<string, unknown>, config: {limit?: number;}): StepResult => Step.next(Number(params.amount) > Number(config.limit ?? 0) ? 'big' : 'small', params)
};

/**
 * Throws `config.message` the first `config.failures` times (counted in process global data), then passes.
 */
export const flakyHandler: EntryHandler<{failures?: number; message?: string;}> = {
    type: 'Flaky',
    version: 1,
    outputs: () => [{name: Ports.ACTION}],
    run: (ctx: RunContext, params: Record<string, unknown>, config: {failures?: number; message?: string;}): StepResult => {
        const key = `flaky:${ctx.entry.id}`;
        const count = Number(ctx.global.get(key) ?? 0);

        ctx.global.set(key, count + 1);

        if (count < (config.failures ?? Infinity)) {
            throw new Error(config.message ?? 'flaky');
        }

        return Step.next(Ports.ACTION, params);
    }
};

/**
 * Registry with the basic handlers and the test handlers.
 * @returns {EntryHandlerRegistry}
 */
export const testRegistry = (): EntryHandlerRegistry => BasicHandlers.register(new EntryHandlerRegistry())
.register(trailHandler)
.register(asyncTrailHandler)
.register(greaterThanHandler)
.register(flakyHandler);

/**
 * Manual clock.
 */
export type Clock = {now: () => number; advance: (ms: number) => void;};

/**
 * Manual clock starting at 1_000_000.
 * @returns {Clock}
 */
export const manualClock = (): Clock => {
    let time = 1_000_000;

    return {
        now: (): number => time,
        advance: (ms: number): void => {
            time += ms;
        }
    };
};

/**
 * Runtime with the test registry, a manual clock and counting ids.
 * @param {Clock} clock
 * @param {object} extra
 * @returns {WorkflowRuntime}
 */
export const testRuntime = (clock: Clock = manualClock(), extra: {onSpawn?: (child: ProcessState, parent: ProcessState) => void;} = {}): WorkflowRuntime => {
    let id = 0;

    return new WorkflowRuntime({
        handlers: testRegistry(),
        now: clock.now,
        idGenerator: (): string => `id${++id}`,
        ...extra
    });
};

/**
 * Small definition builder: entries "id:Type" with config, edges "from.port>to" or "from.port>to.inport".
 */
export class Wf {

    protected _def: WorkflowDefinition;

    public constructor(id: string = 'wf', version: number = 1) {
        this._def = {format: 2, id: id, version: version, name: id, entries: [], edges: []};
    }

    public entry(id: string, type: string, config: Record<string, unknown> = {}, settings?: EntrySettings, name?: string): this {
        const entry: EntryDefinition = {id: id, type: type, typeVersion: 1, config: config};

        if (settings !== undefined) {
            entry.settings = settings;
        }

        if (name !== undefined) {
            entry.name = name;
        }

        this._def.entries.push(entry);

        return this;
    }

    public edge(spec: string): this {
        const [from, to] = spec.split('>');
        const [fromEntry, port] = from.split('.');
        const [toEntry, toPort] = to.split('.');
        const edge: EdgeDefinition = {from: {entry: fromEntry, port: port}, to: {entry: toEntry}};

        if (toPort !== undefined && edge.to !== undefined) {
            edge.to.port = toPort;
        }

        this._def.edges.push(edge);

        return this;
    }

    public chain(...ids: string[]): this {
        for (let i = 0; i < ids.length - 1; i++) {
            this.edge(`${ids[i]}.action>${ids[i + 1]}`);
        }

        return this;
    }

    public settings(settings: WorkflowSettings): this {
        this._def.settings = settings;
        return this;
    }

    public build(): WorkflowDefinition {
        return JSON.parse(JSON.stringify(this._def)) as WorkflowDefinition;
    }

}