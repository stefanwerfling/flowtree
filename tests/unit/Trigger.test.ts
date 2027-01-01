// New: triggers (Schedule, ErrorTrigger, ProcessTriggers) and their helpers
import {describe, expect, it} from 'vitest';
import {
    CronExpression,
    EntryCategories,
    MemoryExecutionQueue,
    MemoryProcessStore,
    ProcessEngine,
    type ProcessState,
    ProcessStatus,
    ProcessTriggers,
    ScheduleRules,
    ScheduleUnit,
    WorkflowCompiler,
    ZonedTime
} from '../../src/index.js';
import {type Clock, manualClock, testRegistry, Wf} from './runtimeHelpers.js';

const utc = (iso: string): number => Date.parse(iso);
const iso = (ms: number | null): string | null => ms === null ? null : new Date(ms).toISOString();

const errors = (wf: Wf): string[] => {
    const result = WorkflowCompiler.compile(wf.build(), testRegistry());

    return result.ok ? [] : result.errors.map((e: {path: string; message: string;}): string => `${e.path}: ${e.message}`);
};

describe('ZonedTime', () => {
    it('reads the wall clock of a zone', () => {
        expect(ZonedTime.wall(utc('2027-01-04T06:30:00Z'), 'Europe/Berlin')).toMatchObject({year: 2027, month: 1, day: 4, hour: 7, minute: 30, weekday: 1});
        expect(ZonedTime.wall(utc('2027-07-04T06:30:00Z'), 'Europe/Berlin').hour).toBe(8);
    });

    it('finds the time of a wall clock, none in a daylight saving gap', () => {
        expect(iso(ZonedTime.toUtc(2027, 1, 4, 7, 0, 0, 'Europe/Berlin'))).toBe('2027-01-04T06:00:00.000Z');
        expect(iso(ZonedTime.toUtc(2027, 7, 4, 7, 0, 0, 'Europe/Berlin'))).toBe('2027-07-04T05:00:00.000Z');
        // 28 March 2027: 02:00 -> 03:00
        expect(ZonedTime.toUtc(2027, 3, 28, 2, 30, 0, 'Europe/Berlin')).toBeNull();
        // 31 October 2027: 02:30 twice, the first one
        expect(iso(ZonedTime.toUtc(2027, 10, 31, 2, 30, 0, 'Europe/Berlin'))).toBe('2027-10-31T00:30:00.000Z');
        expect(ZonedTime.isZone('Mars/Olympus')).toBe(false);
    });
});

describe('CronExpression', () => {
    it('parses lists, ranges, steps and names', () => {
        expect(CronExpression.check('*/15 8-17 * * MON-FRI')).toBeNull();
        expect(CronExpression.check('0 0 12 1,15 JAN,jul ?')).toBeNull();
        expect(CronExpression.check('61 * * * *')).toContain('out of 0-59');
        expect(CronExpression.check('* * *')).toContain('5 or 6 fields');
        expect(CronExpression.check('*/0 * * * *')).toContain('invalid step');
        expect(CronExpression.check('5-1 * * * *')).toContain('backwards');
    });

    it('finds the next time in a zone', () => {
        const weekdays = new CronExpression('0 7 * * 1-5');

        // Saturday 2 January 2027 -> Monday 4 January, 07:00 Berlin
        expect(iso(weekdays.next(utc('2027-01-02T10:00:00Z'), 'Europe/Berlin'))).toBe('2027-01-04T06:00:00.000Z');
        expect(iso(new CronExpression('*/10 * * * * *').next(utc('2027-01-01T00:00:05Z'), 'UTC'))).toBe('2027-01-01T00:00:10.000Z');
        // 29 February
        expect(iso(new CronExpression('0 0 29 2 *').next(utc('2027-03-01T00:00:00Z'), 'UTC'))).toBe('2028-02-29T00:00:00.000Z');
        expect(new CronExpression('0 0 31 2 *').next(utc('2027-01-01T00:00:00Z'), 'UTC')).toBeNull();
        // day or weekday: the 1st or Sundays
        expect(iso(new CronExpression('0 0 1 * 0').next(utc('2027-01-01T01:00:00Z'), 'UTC'))).toBe('2027-01-03T00:00:00.000Z');
        // 7 is Sunday
        expect(iso(new CronExpression('0 0 * * 7').next(utc('2027-01-01T01:00:00Z'), 'UTC'))).toBe('2027-01-03T00:00:00.000Z');
    });

    it('skips a time in the daylight saving gap', () => {
        expect(iso(new CronExpression('30 2 * * *').next(utc('2027-03-27T12:00:00Z'), 'Europe/Berlin'))).toBe('2027-03-29T00:30:00.000Z');
    });
});

describe('ScheduleRules', () => {
    it('turns rules into cron expressions', () => {
        expect(ScheduleRules.toCron({every: ScheduleUnit.seconds, interval: 30})).toBe('*/30 * * * * *');
        expect(ScheduleRules.toCron({every: ScheduleUnit.minutes, interval: 15})).toBe('0 */15 * * * *');
        expect(ScheduleRules.toCron({every: ScheduleUnit.hours, minute: 5})).toBe('0 5 * * * *');
        expect(ScheduleRules.toCron({every: ScheduleUnit.days, hour: 7, minute: 30})).toBe('0 30 7 * * *');
        expect(ScheduleRules.toCron({every: ScheduleUnit.weeks, weekdays: [5, 1], hour: 9})).toBe('0 0 9 * * 1,5');
        expect(ScheduleRules.toCron({every: ScheduleUnit.months, interval: 3, day: 31, hour: 6})).toBe('0 0 6 31 */3 *');
        expect(ScheduleRules.toCron({every: ScheduleUnit.cron, cron: '0 12 * * *'})).toBe('0 12 * * *');
    });

    it('checks rules and the time zone', () => {
        expect(ScheduleRules.check({rules: []})).toEqual(['rules: add at least one rule']);
        expect(ScheduleRules.check({rules: [{every: ScheduleUnit.hours, interval: 30, minute: 61}], timezone: 'Nowhere/City'})).toEqual([
            'timezone: unknown time zone "Nowhere/City"',
            'rules[0].interval: 30 is out of 1-23',
            'rules[0].minute: 61 is out of 0-59',
            'rules[0]: cron minute: 61 is out of 0-59'
        ]);
        expect(ScheduleRules.check({rules: [{every: ScheduleUnit.cron}]})).toEqual(['rules[0].cron: enter a cron expression']);
    });

    it('gives the earliest run of all rules', () => {
        const config = {
            rules: [{every: ScheduleUnit.days, hour: 7}, {every: ScheduleUnit.weeks, weekdays: [1], hour: 6}],
            timezone: 'Europe/Berlin'
        };

        // Sunday 3 January 2027 12:00 Berlin -> Monday 06:00 (weekly) before 07:00 (daily)
        expect(iso(ScheduleRules.next(config, utc('2027-01-03T11:00:00Z')))).toBe('2027-01-04T05:00:00.000Z');
        expect(ScheduleRules.upcoming(config, utc('2027-01-03T11:00:00Z'), 3).map(iso)).toEqual([
            '2027-01-04T05:00:00.000Z',
            '2027-01-04T06:00:00.000Z',
            '2027-01-05T06:00:00.000Z'
        ]);
    });
});

describe('Trigger entries', () => {
    it('are start entries with a checked config', () => {
        expect(errors(new Wf().entry('s', 'Schedule', {rules: [{every: 'days', hour: 7}], timezone: 'Europe/Berlin'}).entry('e', 'End').chain('s', 'e'))).toEqual([]);
        expect(errors(new Wf().entry('s', 'Schedule', {rules: [{every: 'cron', cron: '99 * * * *'}]}).entry('e', 'End').chain('s', 'e'))[0])
        .toContain('out of 0-59');
        expect(errors(new Wf().entry('t', 'ErrorTrigger', {}).entry('e', 'End').chain('t', 'e'))).toEqual([]);
    });

    it('lists the groups in display order', () => {
        expect(['code', 'zeta', 'trigger', 'list', 'alpha', 'flow'].sort(EntryCategories.compare)).toEqual(['trigger', 'flow', 'list', 'code', 'alpha', 'zeta']);
    });
});
describe('ProcessTriggers', () => {
    const setup = (clock: Clock): {engine: ProcessEngine; queue: MemoryExecutionQueue; store: MemoryProcessStore;} => {
        const store = new MemoryProcessStore(clock.now);
        const queue = new MemoryExecutionQueue();
        let id = 0;

        return {
            engine: new ProcessEngine({store: store, queue: queue, runtime: {handlers: testRegistry(), now: clock.now, idGenerator: (): string => `id${++id}`}}),
            queue: queue,
            store: store
        };
    };

    const processes = async(store: MemoryProcessStore, workflow: string): Promise<ProcessState[]> => {
        const list: ProcessState[] = [];

        for await (const state of store.find({workflow: workflow})) {
            list.push(state);
        }

        return list;
    };

    it('starts the due schedules and drops missed runs', async() => {
        const clock = manualClock();
        const {engine, queue, store} = setup(clock);

        await engine.deploy(new Wf('tick')
        .entry('s', 'Schedule', {rules: [{every: 'seconds', interval: 30}], params: {kind: 'report'}, timezone: 'UTC'})
        .entry('e', 'End').chain('s', 'e').build());
        await engine.listen();

        expect(engine.triggers.list()).toMatchObject([{workflow: 'tick', entry: 's', type: 'Schedule', next: 1_020_000}]);
        expect(await engine.triggers.tick()).toBe(0);

        // 10 minutes later: one run, not twenty
        clock.advance(600_000);
        expect(await engine.triggers.tick()).toBe(1);
        expect(await engine.triggers.tick()).toBe(0);
        await queue.idle();

        const [state] = await processes(store, 'tick');

        expect(state).toMatchObject({status: ProcessStatus.ended, triggerSource: ProcessTriggers.SOURCE_SCHEDULE});
        expect(state.result).toEqual({kind: 'report', schedule: {at: 1_020_000}});
        expect(engine.triggers.list()[0].next).toBe(1_620_000);
    });

    it('starts the error triggers of other workflows for a failed process', async() => {
        const {engine, queue, store} = setup(manualClock());

        await engine.deploy(new Wf('broken').entry('s', 'Start').entry('x', 'Flaky', {message: 'disk full'}).entry('e', 'End').chain('s', 'x', 'e').build());
        await engine.deploy(new Wf('alarm').entry('t', 'ErrorTrigger', {}).entry('e', 'End').chain('t', 'e').build());
        await engine.deploy(new Wf('other').entry('t', 'ErrorTrigger', {workflows: ['nothing']}).entry('e', 'End').chain('t', 'e').build());
        await engine.listen();

        await engine.start('broken');
        await queue.idle();

        const alarms = await processes(store, 'alarm');

        expect(alarms).toHaveLength(1);
        expect(alarms[0].triggerSource).toBe(ProcessTriggers.SOURCE_ERROR);
        expect(alarms[0].result).toMatchObject({failed: {workflow: 'broken', version: 1, entry: 'x', error: expect.stringContaining('disk full')}});
        expect(await processes(store, 'other')).toHaveLength(0);
    });

    it('starts only when the filter holds', async() => {
        const clock = manualClock();
        const {engine, queue, store} = setup(clock);

        await engine.deploy(new Wf('broken').entry('s', 'Start').entry('x', 'Flaky', {message: 'disk full'}).entry('e', 'End').chain('s', 'x', 'e').build());
        await engine.deploy(new Wf('disk').entry('t', 'ErrorTrigger', {filter: {field: 'failed.error', op: 'contains', value: 'DISK', ignoreCase: true}}).entry('e', 'End').chain('t', 'e').build());
        await engine.deploy(new Wf('net').entry('t', 'ErrorTrigger', {filter: {match: 'all', rules: [{field: 'failed.error', op: 'contains', value: 'timeout'}]}}).entry('e', 'End').chain('t', 'e').build());
        await engine.deploy(new Wf('tick')
        .entry('s', 'Schedule', {rules: [{every: 'seconds', interval: 30}], params: {on: false}, timezone: 'UTC', filter: {field: 'on', op: 'eq', value: true}})
        .entry('e', 'End').chain('s', 'e').build());
        await engine.listen();

        await engine.start('broken');
        clock.advance(600_000);
        expect(await engine.triggers.tick()).toBe(0);
        await queue.idle();

        expect(await processes(store, 'disk')).toHaveLength(1);
        expect(await processes(store, 'net')).toHaveLength(0);
        expect(await processes(store, 'tick')).toHaveLength(0);
        // the filtered run is not repeated on the next tick
        expect(engine.triggers.list().find((t) => t.workflow === 'tick')?.next).toBe(1_620_000);
    });

    it('checks the filter at compile time', () => {
        const result = WorkflowCompiler.compile(new Wf().entry('t', 'ErrorTrigger', {filter: {field: '', op: 'eq'}}).entry('e', 'End').chain('t', 'e').build(), testRegistry());
        const schedule = WorkflowCompiler.compile(new Wf()
        .entry('s', 'Schedule', {rules: [{every: 'seconds', interval: 30}], filter: {rules: []}}).entry('e', 'End').chain('s', 'e').build(), testRegistry());

        expect(result.ok ? [] : result.errors.map((e) => e.message).join()).toMatch(/filter: field and op are required/u);
        expect(schedule.ok ? [] : schedule.errors.map((e) => e.message).join()).toMatch(/filter: rules: at least one rule/u);
    });

    it('keeps the latest version', async() => {
        const {engine} = setup(manualClock());
        const v2 = new Wf('wf', 2).entry('t', 'ErrorTrigger', {}).entry('e', 'End').chain('t', 'e').build();

        expect(engine.triggers.register(v2)).toBe(true);
        expect(engine.triggers.register(new Wf('wf', 1).entry('s', 'Start').entry('e', 'End').chain('s', 'e').build())).toBe(false);
        expect(engine.triggers.list()).toHaveLength(1);
        engine.triggers.unregister('wf');
        expect(engine.triggers.list()).toEqual([]);
    });
});