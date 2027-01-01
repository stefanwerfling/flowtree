// New: test fixtures of the format 1 layer (entry classes, graph builders)
/* eslint-disable max-classes-per-file -- test fixture classes */
import {expect} from 'vitest';
import {Time} from '../../src/Core/Time.js';
import {
    Action,
    Condition,
    End,
    type Entry,
    type EntryData,
    type EntryExecuteResult,
    EntryGroup,
    type EntryGroupData,
    type EntryParams,
    EntryTypeRegistry,
    Equal,
    FieldTo,
    Start,
    WorkflowManager
} from '../../src/index.js';

/**
 * Action that appends its description to params.trail.
 */
export class TrailAction extends Action {

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const trail = Array.isArray(params.trail) ? params.trail as string[] : [];
        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, {...params, trail: [...trail, this.getDescription()]});
    }

}

/**
 * Async action: waits a tick, then appends its description to params.trail.
 */
export class AsyncTrailAction extends Action {

    public async execute(params: EntryParams): Promise<void> {
        if (!this._setStart(params)) {
            return;
        }

        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 1);
        });

        const trail = Array.isArray(params.trail) ? params.trail as string[] : [];
        const entry = this.getLinkObject();

        this._setEnd();

        await this._executeNext(entry, {...params, trail: [...trail, this.getDescription()]});
    }

}

/**
 * Condition: link "big" when params.amount > param "limit", else "small".
 */
export class GreaterThan extends Condition {

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const limit = Number(this.getParamList().getParam('limit')?.getValue() ?? 0);
        const entry = this.getLinkObject(Number(params.amount) > limit ? 'big' : 'small');

        this._setEnd();

        return this._executeNext(entry, params);
    }

    public override acceptLinks(): string[] {
        return ['big', 'small'];
    }

}

EntryTypeRegistry.register('TrailAction', TrailAction);
EntryTypeRegistry.register('AsyncTrailAction', AsyncTrailAction);
EntryTypeRegistry.register('GreaterThan', GreaterThan);

/**
 * Fresh WorkflowManager for a test.
 */
export const resetManager = (): WorkflowManager => {
    WorkflowManager.setInstance(null);
    return WorkflowManager.getInstance();
};

/**
 * Add entries to the manager list and put them in the group of `start`.
 * @param {Start} start
 * @param {Entry[]} entries
 * @returns {EntryGroup}
 */
export const addGroup = (start: Start, ...entries: Entry[]): EntryGroup => {
    const list = WorkflowManager.getInstance().getEntryList();

    for (const entry of [start, ...entries]) {
        entry.setGroupEntryId(start.getId());
        list.addEntry(entry);
    }

    return new EntryGroup(start.getId());
};

/**
 * Create a described entry.
 * @param {Entry} entry
 * @param {string} description
 * @returns {T}
 */
export const described = <T extends Entry>(entry: T, description: string): T => {
    entry.setDescription(description);
    return entry;
};

/**
 * Start -> action(s) -> End, linear.
 * @param {string[]} names
 * @returns {{start: Start, end: End, group: EntryGroup}}
 */
export const linearFlow = (names: string[]): {start: Start; end: End; group: EntryGroup;} => {
    const start = described(new Start(), 'start');
    const end = described(new End(), 'end');
    const actions = names.map((name: string): TrailAction => described(new TrailAction(), name));
    const chain: Entry[] = [start, ...actions, end];

    for (let i = 0; i < chain.length - 1; i++) {
        chain[i].addLink(Action.LINK_ACTION, chain[i + 1]);
    }

    const group = addGroup(start, ...actions, end);

    return {start: start, end: end, group: group};
};

type NormalEntry = {
    class: string;
    description: string;
    timeout: number | null;
    params: {name: string; value: unknown;}[];
    links: {name: string; target: number | string;}[];
};

/**
 * Graph without ids (targets as entry index) - equal for identical graphs.
 * @param {EntryGroupData} data
 * @returns {object}
 */
export const normalize = (data: EntryGroupData): {group: number; count: number; entrys: NormalEntry[];} => {
    const index = new Map<string, number>(data.entrys.map((entry: EntryData, i: number): [string, number] => [entry.id, i]));

    for (const entry of data.entrys) {
        expect(entry.groupid).toBe(data.id);
    }

    return {
        group: index.get(data.id ?? '') ?? -1,
        count: data.count,
        entrys: data.entrys.map((entry: EntryData): NormalEntry => ({
            class: entry.class,
            description: entry.description,
            timeout: entry.timeout ?? null,
            params: entry.params.map((p: {name: string; value: unknown;}): {name: string; value: unknown;} => ({name: p.name, value: p.value})),
            links: entry.links.map((l: {name: string; entryid: string;}): {name: string; target: number | string;} => ({
                name: l.name,
                target: index.get(l.entryid) ?? `external:${l.entryid}`
            }))
        }))
    };
};

/**
 * Start -> Equal(true: GreaterThan(big/small -> End), false: FieldTo -> End, timeout -> End).
 * @returns {EntryGroup}
 */
export const buildSample = (): EntryGroup => {
    const start = described(new Start(), 'Order <received> & "checked"');
    const equal = described(new Equal(null, 'status', 'paid'), 'paid?]]> tricky');
    const gt = described(new GreaterThan(), 'amount check');
    const fieldTo = described(new FieldTo(null, {amount: 'total'}), 'rename');
    const big = described(new TrailAction(), 'big');
    const end = described(new End(), 'done');

    equal.setTimeout(new Time(2000000000));
    gt.getParamList().addParamValue('limit', 100);
    gt.getParamList().addParamValue('meta', {tags: ['a', 'b'], nested: {x: 1}, flag: true, none: null});
    gt.getParamList().addParamValue('text', 'line <1> & "2"');
    gt.getParamList().addParamValue('list', [1, 'two', false]);

    start.addLink('', equal);
    equal.addLink(Equal.LINK_TRUE, gt);
    equal.addLink(Equal.LINK_FALSE, fieldTo);
    equal.addLink('timeout', end);
    gt.addLink('big', big);
    gt.addLink('small', end);
    big.addLink('', end);
    fieldTo.addLink('', end);

    return addGroup(start, equal, gt, fieldTo, big, end);
};