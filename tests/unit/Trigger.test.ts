// New: triggers (Schedule, Webhook, ErrorTrigger, RespondWebhook) and their helpers
import {describe, expect, it} from 'vitest';
import {
    CronExpression,
    EntryCategories,
    ProcessStatus,
    RespondWebhookHandler,
    ScheduleRules,
    ScheduleUnit,
    WebhookPath,
    WorkflowCompiler,
    ZonedTime
} from '../../src/index.js';
import {manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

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

describe('WebhookPath', () => {
    it('checks and matches paths with values', () => {
        expect(WebhookPath.check('/orders/:id/')).toBeNull();
        expect(WebhookPath.check('')).toContain('enter a path');
        expect(WebhookPath.check('a b')).toContain('letters, digits');
        expect(WebhookPath.check(':id/:id')).toContain('used twice');
        expect(WebhookPath.match('orders/:id', '/Orders/4%2F2')).toEqual({id: '4/2'});
        expect(WebhookPath.match('orders/:id', 'orders')).toBeNull();
        expect(WebhookPath.match('orders/new', 'orders/old')).toBeNull();
        expect(WebhookPath.fixedSegments('orders/:id/items')).toBe(2);
    });
});

describe('Trigger entries', () => {
    it('are start entries with a checked config', () => {
        expect(errors(new Wf().entry('s', 'Schedule', {rules: [{every: 'days', hour: 7}], timezone: 'Europe/Berlin'}).entry('e', 'End').chain('s', 'e'))).toEqual([]);
        expect(errors(new Wf().entry('s', 'Schedule', {rules: [{every: 'cron', cron: '99 * * * *'}]}).entry('e', 'End').chain('s', 'e'))[0])
        .toContain('out of 0-59');
        expect(errors(new Wf().entry('h', 'Webhook', {path: 'orders/:id', method: 'POST'}).entry('e', 'End').chain('h', 'e'))).toEqual([]);
        expect(errors(new Wf().entry('h', 'Webhook', {path: 'a b', timeout: 900}).entry('e', 'End').chain('h', 'e'))[0])
        .toMatch(/path: .*letters.*timeout: 1-300/u);
        expect(errors(new Wf().entry('t', 'ErrorTrigger', {}).entry('e', 'End').chain('t', 'e'))).toEqual([]);
        expect(errors(new Wf().entry('s', 'Start').entry('r', 'RespondWebhook', {status: 99, text: 'x', bodyFrom: 'a'}).entry('e', 'End').chain('s', 'r', 'e'))[0])
        .toMatch(/status: 100-599.*either a text body/u);
    });

    it('answers the webhook call once, with placeholders', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf()
        .entry('h', 'Webhook', {path: 'orders/:id', response: 'respond'})
        .entry('r', 'RespondWebhook', {status: 201, headers: {'X-Order': '{{params.route.id}}'}, bodyFrom: 'body.order'})
        .entry('r2', 'RespondWebhook', {text: 'second'})
        .entry('e', 'End')
        .chain('h', 'r', 'r2', 'e').build());

        const state = rt.runSync(rt.create('wf', {params: {route: {id: '7'}, body: {order: {total: 3}}}}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.global[RespondWebhookHandler.GLOBAL]).toEqual({status: 201, headers: {'X-Order': '7'}, body: {total: 3}});
    });

    it('lists the groups in display order', () => {
        expect(['code', 'zeta', 'trigger', 'list', 'alpha', 'flow'].sort(EntryCategories.compare)).toEqual(['trigger', 'flow', 'list', 'code', 'alpha', 'zeta']);
    });
});