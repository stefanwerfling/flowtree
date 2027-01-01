// New: entries of E2 (lists, fields, json, text, date, math, StopError, Counter) and their helpers
import {describe, expect, it} from 'vitest';
import {
    DateUnit,
    DateValue,
    Formula,
    Holidays,
    ProcessStatus,
    WorkflowCompiler
} from '../../src/index.js';
import {manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

/**
 * Run Start -> entry -> End (error port -> Set failed -> End) and give the params at the end.
 * @param {string} type
 * @param {Record<string, unknown>} config
 * @param {Record<string, unknown>} params
 * @returns {Record<string, unknown>}
 */
const run = (type: string, config: Record<string, unknown>, params: Record<string, unknown> = {}): Record<string, unknown> => {
    const rt = testRuntime(manualClock());
    const wf = new Wf().entry('s', 'Start').entry('x', type, config).entry('e', 'End');
    const ports = testRegistry().get(type, 1)?.outputs(config as never).map((p): string => p.name) ?? [];

    if (ports.includes('action')) {
        wf.chain('s', 'x', 'e');
    } else {
        wf.chain('s', 'x');
    }

    if (ports.includes('error')) {
        wf.entry('f', 'Set', {values: {failed: true}}).entry('e2', 'End').edge('x.error>f').chain('f', 'e2');
    }

    rt.loadDefinition(wf.build());

    const state = rt.runSync(rt.create('wf', {params: params}));

    if (state.status === ProcessStatus.failed) {
        const stop = state.tokens.find((t): boolean => t.stop?.error !== undefined)?.stop;

        return {stopped: stop?.error?.message ?? stop?.message};
    }

    return state.result ?? {};
};

const errors = (type: string, config: Record<string, unknown>): string => {
    const result = WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('x', type, config).entry('e', 'End').chain('s', 'x', 'e').build(), testRegistry());

    return result.ok ? '' : result.errors.map((e): string => e.message).join(' | ');
};

const orders = [
    {id: 1, total: 50, email: 'a@x.de', due: '2027-03-01'},
    {id: 2, total: 250, email: 'b@x.de', due: '2027-01-15'},
    {id: 3, total: '120', email: 'a@x.de'},
    {id: 4, total: 9, email: 'c@x.de', due: '2026-12-24'}
];

describe('List entries', () => {
    it('filters by rules on the element', () => {
        expect(run('Filter', {field: 'orders', rules: [{field: 'item.total', op: 'gt', value: 100}], removed: 'small'}, {orders: orders}))
        .toMatchObject({orders: [orders[1], orders[2]], small: [orders[0], orders[3]]});
        expect(run('Filter', {field: 'orders', as: 'o', match: 'any', rules: [{field: 'oIndex', op: 'eq', value: 0}, {field: 'o.email', op: 'eq', value: 'c@x.de'}], target: 'picked'}, {orders: orders}).picked)
        .toEqual([orders[0], orders[3]]);
        expect(run('Filter', {field: 'none', rules: [{field: 'item', op: 'exists'}]}, {}).none).toEqual([]);
        expect(run('Filter', {field: 'text', rules: [{field: 'item', op: 'exists'}]}, {text: 'x'}).stopped).toContain('not a list');
        expect(errors('Filter', {field: 'orders', rules: []})).toContain('at least one rule');
    });

    it('sorts by keys, numbers and dates, missing last', () => {
        const ids = (list: unknown): unknown[] => (list as {id: number;}[]).map((o): number => o.id);

        expect(ids(run('Sort', {field: 'orders', keys: [{path: 'total', direction: 'desc'}]}, {orders: orders}).orders)).toEqual([2, 3, 1, 4]);
        expect(ids(run('Sort', {field: 'orders', keys: [{path: 'due', kind: 'date'}]}, {orders: orders}).orders)).toEqual([4, 2, 1, 3]);
        expect(ids(run('Sort', {field: 'orders', keys: [{path: 'email'}, {path: 'id', direction: 'desc'}], target: 'by'}, {orders: orders}).by)).toEqual([3, 1, 2, 4]);
        expect(run('Sort', {field: 'names'}, {names: ['b10', 'B2', 'a']}).names).toEqual(['a', 'B2', 'b10']);
    });

    it('limits and removes duplicates', () => {
        expect(run('Limit', {field: 'l', count: 2}, {l: [1, 2, 3]}).l).toEqual([1, 2]);
        expect(run('Limit', {field: 'l', count: 2, from: 'last', target: 't'}, {l: [1, 2, 3]})).toEqual({l: [1, 2, 3], t: [2, 3]});
        expect(errors('Limit', {field: 'l', count: -1})).toContain('integer >= 0');
        expect((run('Unique', {field: 'orders', paths: ['email']}, {orders: orders}).orders as unknown[]).length).toBe(3);
        expect(run('Unique', {field: 'orders', paths: ['email'], keepLast: true}, {orders: orders}).orders).toEqual([orders[1], orders[2], orders[3]]);
        expect(run('Unique', {field: 'l'}, {l: [{a: 1, b: 2}, {b: 2, a: 1}, 1, '1', 1]}).l).toEqual([{a: 1, b: 2}, 1, '1']);
    });
});

describe('Data entries', () => {
    it('renames, removes and keeps fields', () => {
        expect(run('Fields', {rename: {'a.b': 'c', 'x': 'y'}, remove: ['d']}, {a: {b: 1, k: 2}, d: 3, e: 4})).toEqual({a: {k: 2}, c: 1, e: 4});
        expect(run('Fields', {keep: ['a.k', 'e']}, {a: {b: 1, k: 2}, d: 3, e: 4})).toEqual({a: {k: 2}, e: 4});
    });

    it('parses and writes JSON, error port on bad text', () => {
        expect(run('Json', {mode: 'parse', field: 'body', target: 'data'}, {body: '{"a":[1,2]}'}).data).toEqual({a: [1, 2]});
        expect(run('Json', {mode: 'stringify', field: 'data'}, {data: {a: 1}}).data).toBe('{"a":1}');
        expect(run('Json', {mode: 'parse', field: 'body'}, {body: '{a'})).toMatchObject({failed: true, error: {name: 'SyntaxError'}});
    });

    it('works on texts', () => {
        const text = (config: Record<string, unknown>, value: unknown): unknown => run('Text', {field: 't', target: 'r', ...config}, {t: value, nr: '7'}).r;

        expect(text({operation: 'between', start: 'Order #', end: ' '}, 'Re: Order #A-17 shipped')).toBe('A-17');
        expect(text({operation: 'between', start: 'order #', ignoreCase: true}, 'Order #A-17')).toBe('A-17');
        expect(text({operation: 'replace', search: 'a', replacement: '$&x', all: true}, 'banana')).toBe('b$&xn$&xn$&x');
        expect(text({operation: 'replace', search: '(\\d+)', replacement: '<$1>', regex: true}, 'a 12 b 3')).toBe('a <12> b 3');
        expect(text({operation: 'replace', search: 'X', replacement: '{{params.nr}}'}, 'nr X')).toBe('nr 7');
        expect(text({operation: 'capitalize'}, 'anna-lena müller')).toBe('Anna-Lena Müller');
        expect(text({operation: 'match', search: '^\\d{5}$', regex: true}, '12345')).toBe(true);
        expect(text({operation: 'extract', search: 'id=(\\w+)', regex: true, all: true}, 'id=a&id=b')).toEqual(['a', 'b']);
        expect(text({operation: 'extract', search: 'zz'}, 'abc')).toBeNull();
        expect(text({operation: 'split', separator: ';'}, 'a;b')).toEqual(['a', 'b']);
        expect(text({operation: 'join', separator: ', '}, ['a', 1])).toBe('a, 1');
        expect(text({operation: 'length'}, 'äöü')).toBe(3);
        expect(errors('Text', {operation: 'match', field: 't', search: '(', regex: true})).toContain('search:');
        expect(errors('Text', {operation: 'replace', field: 't'})).toContain('search: required');
    });

    it('calculates formulas, error port on bad values', () => {
        expect(run('Calculate', {formula: 'round(o.total * o.count * 1.19, 2)'}, {o: {total: '10.05', count: 3}}).result).toBe(35.88);
        expect(run('Calculate', {formula: '-2^2 + 2^3^2 + 7 % 4 + max(1, items[1], 3) / 2', target: 'v'}, {items: [1, 8]}).v).toBe(-4 + 512 + 3 + 4);
        expect(run('Calculate', {formula: 'a / b'}, {a: 1, b: 0})).toMatchObject({failed: true, error: {message: expect.stringContaining('finite')}});
        expect(run('Calculate', {formula: 'a + 1'}, {})).toMatchObject({failed: true, error: {message: 'param "a" is not set'}});
        expect(run('Calculate', {formula: '10 / 3', decimals: 2}).result).toBe(3.33);
        expect(errors('Calculate', {formula: '2 +'})).toContain('ends too early');
        expect(errors('Calculate', {formula: 'exec(1)'})).toContain('unknown function "exec"');
        expect(errors('Calculate', {formula: '(1'})).toContain('")" missing');
        expect(Formula.params(Formula.parse('a.b + min(c, 2)'))).toEqual(['a.b', 'c']);
    });

    it('stops with an error message', () => {
        expect(run('StopError', {message: 'Order {{params.order}} has no customer'}, {order: 'A-7'})).toEqual({stopped: 'Order A-7 has no customer'});
        expect(errors('StopError', {message: ' '})).toContain('enter the error message');
    });

    it('counts in the process', () => {
        const rt = testRuntime(manualClock());

        // a loop: count, go back while tries < 3
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('c', 'Counter', {name: 'tries'})
        .entry('k', 'Condition', {field: 'tries', op: 'lt', value: 3})
        .entry('r', 'Counter', {name: 'other', start: 10, step: 5})
        .entry('e', 'End')
        .chain('s', 'c', 'k')
        .edge('k.true>c')
        .edge('k.false>r')
        .chain('r', 'e')
        .build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.result).toMatchObject({tries: 3, other: 15});
        expect(state.global['counter.tries']).toBe(3);
        expect(run('Counter', {name: 'n', reset: true, start: 4, target: 'x.n'}).x).toEqual({n: 4});
    });
});

describe('DateTime', () => {
    const now = Date.parse('2027-01-01T10:00:00Z');
    const date = (config: Record<string, unknown>, params: Record<string, unknown> = {}): unknown => {
        const rt = testRuntime({now: (): number => now, advance: (): void => undefined} as never);

        rt.loadDefinition(new Wf().entry('s', 'Start').entry('x', 'DateTime', {target: 'r', ...config}).entry('e', 'End')
        .entry('f', 'Set', {values: {failed: true}}).entry('e2', 'End').chain('s', 'x', 'e').edge('x.error>f').chain('f', 'e2').build());

        const result = rt.runSync(rt.create('wf', {params: params})).result ?? {};

        return result.failed === true ? result.error : result.r;
    };

    it('adds, formats and measures on the wall clock', () => {
        expect(date({operation: 'now'})).toBe('2027-01-01T10:00:00.000Z');
        expect(date({operation: 'now', format: 'dd.MM.yyyy HH:mm EEEE', timezone: 'Europe/Berlin'})).toBe('01.01.2027 11:00 Friday');
        expect(date({operation: 'add', field: 'd', amount: 1, unit: 'months'}, {d: '2027-01-31T08:00:00Z'})).toBe('2027-02-28T08:00:00.000Z');
        // over the change to summer time: the same wall clock time one day later
        expect(date({operation: 'add', field: 'd', amount: 1, unit: 'days', timezone: 'Europe/Berlin', format: 'iso'}, {d: '2027-03-27 09:00'}))
        .toBe('2027-03-28T09:00:00.000+02:00');
        expect(date({operation: 'subtract', field: 'd', amountFrom: 'n', unit: 'hours', format: 'ms'}, {d: 7200000, n: '1'})).toBe(3600000);
        expect(date({operation: 'format', field: 'd', format: 'yyyy-MM-dd \'at\' H:mm'}, {d: '24.12.2026 18:05'})).toBe('2026-12-24 at 18:05');
        expect(date({operation: 'between', field: 'a', to: 'b', unit: 'days'}, {a: '2027-01-01', b: '2027-01-11T12:00:00Z'})).toBe(10.5);
        expect(date({operation: 'between', field: 'a', to: 'b', unit: 'months'}, {a: '2027-01-31', b: '2027-03-30'})).toBe(1);
        expect(date({operation: 'round', field: 'd', unit: 'minutes', amount: 15, round: 'nearest'}, {d: '2027-01-01T10:08:00Z'})).toBe('2027-01-01T10:15:00.000Z');
        expect(date({operation: 'round', field: 'd', unit: 'months'}, {d: '2027-05-20T10:08:00Z'})).toBe('2027-05-01T00:00:00.000Z');
        expect(date({operation: 'format', field: 'd', format: 'iso'}, {d: 'soon'})).toMatchObject({message: expect.stringContaining('is no date')});
    });

    it('gives parts and holiday info', () => {
        expect(date({operation: 'parts', field: 'd'}, {d: '2027-01-01T10:00:00Z'})).toMatchObject({year: 2027, weekday: 5, week: 53, quarter: 1, dayOfYear: 1});
        expect(date({operation: 'info', field: 'd', region: 'BY'}, {d: '2027-05-27'})).toMatchObject({holiday: true, holidayName: 'Fronleichnam', weekend: false});
        expect(date({operation: 'info', field: 'd'}, {d: '2027-05-27'})).toMatchObject({holiday: false, holidayName: null});
        expect(errors('DateTime', {operation: 'add', field: 'd'})).toContain('amount or amountFrom');
        expect(errors('DateTime', {operation: 'info', field: 'd', region: 'XX', timezone: 'Mars/Base'})).toMatch(/timezone.*region|region.*timezone/u);
    });

    it('knows the German holidays', () => {
        expect(Holidays.easter(2027)).toEqual({month: 3, day: 28});
        expect(Holidays.easter(2024)).toEqual({month: 3, day: 31});
        expect(Holidays.of(2027).map((h): string => h.date)).toEqual(['2027-01-01', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17',
            '2027-10-03', '2027-12-25', '2027-12-26']);
        expect(Holidays.nameOf(2027, 11, 17, 'SN')).toBe('Buß- und Bettag');
        expect(Holidays.nameOf(2017, 10, 31, 'NI')).toBeNull();
        expect(Holidays.nameOf(2027, 10, 31, 'NI')).toBe('Reformationstag');
    });

    it('reads date texts', () => {
        expect(DateValue.parse('2027-01-01T10:00:00+01:00')).toBe(Date.parse('2027-01-01T09:00:00Z'));
        expect(DateValue.parse('2027-01-01 10:00', 'Europe/Berlin')).toBe(Date.parse('2027-01-01T09:00:00Z'));
        expect(DateValue.parse('31.02.2027')).toBeNull();
        expect(DateValue.add(Date.parse('2024-02-29T00:00:00Z'), 1, DateUnit.years)).toBe(Date.parse('2025-02-28T00:00:00Z'));
    });
});