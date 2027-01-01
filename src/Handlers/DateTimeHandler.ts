// New: date entry DateTime (E2 of docs/entries-roadmap.md; date calculate / date info of format 1)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {
    type ConfigFieldHint,
    ConfigWidget,
    DateOperation,
    DateRound,
    type DateTimeConfig,
    DateUnit,
    type ParamSpec,
    ParamType,
    SchemaDateTimeConfig
} from '../Schemas/index.js';
import {ZonedTime} from '../Trigger/ZonedTime.js';
import {DateValue} from './DateValue.js';
import {Holidays} from './Holidays.js';

/**
 * DateTime - one operation on a date (ISO text, `dd.MM.yyyy`, Unix ms): now, add / subtract units, format, parts,
 * span between two dates, round, info (parts + weekend + German holiday of a state). Times of day and months use
 * the wall clock of the time zone. Port error with `error.message` when a value is no date.
 */
export class DateTimeHandler implements EntryHandler<DateTimeConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'DateTime';

    public readonly type = DateTimeHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'date';
    public readonly configSchema = SchemaDateTimeConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'operation', label: 'Operation'},
        {path: 'field', label: 'Date', widget: ConfigWidget.path},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path},
        {path: 'amount', label: 'Number of units'},
        {path: 'amountFrom', label: 'Amount from', widget: ConfigWidget.path},
        {path: 'unit', label: 'Unit'},
        {path: 'to', label: 'Second date', widget: ConfigWidget.path},
        {path: 'round', label: 'Round'},
        {path: 'format', label: 'Format'},
        {path: 'timezone', label: 'Time zone'},
        {path: 'region', label: 'State for holidays'}
    ];
    public readonly docs = [
        'Works with dates (ISO texts like `2027-01-31T08:00:00Z`, `31.01.2027 08:00`, or Unix ms):',
        '',
        '- *now*; *add* / *subtract* units (months keep the day or take the last day of the month)',
        '- *format* with a pattern like `dd.MM.yyyy HH:mm` (`EEEE` weekday), or `iso` / `ms`',
        '- *parts*: year, month, day, hour, ..., weekday, week, quarter; *info*: parts + weekend + German holiday (state e.g. `BY`)',
        '- *between*: the span to a second date in a unit; *round* down / up / to the nearest unit',
        '',
        'Times of day use the time zone (default UTC). **Ports:** `action`, `error` (no date; `error.message`).'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}, {name: Ports.ERROR}];
    }

    /**
     * Target of the result.
     * @param {DateTimeConfig} config
     * @returns {string}
     */
    public static target(config: DateTimeConfig): string {
        if (config.target !== undefined && config.target !== '') {
            return config.target;
        }

        switch (config.operation) {
            case DateOperation.now:
                return 'date';

            case DateOperation.between:
                return 'span';

            case DateOperation.parts:
            case DateOperation.info:
                return 'dateInfo';

            default:
                return config.field ?? 'date';
        }
    }

    public params(config: DateTimeConfig, input: readonly ParamSpec[], port: string): ParamSpec[] {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, {path: 'error.message', type: ParamType.string, description: 'Why the value is no date'});
        }

        const target = DateTimeHandler.target(config);

        if (config.operation === DateOperation.parts || config.operation === DateOperation.info) {
            const fields: [string, ParamType][] = [['year', ParamType.number], ['month', ParamType.number], ['day', ParamType.number],
                ['hour', ParamType.number], ['minute', ParamType.number], ['second', ParamType.number], ['weekday', ParamType.number],
                ['weekdayName', ParamType.string], ['week', ParamType.number], ['quarter', ParamType.number], ['dayOfYear', ParamType.number], ['ms', ParamType.number]];

            if (config.operation === DateOperation.info) {
                fields.push(['weekend', ParamType.boolean], ['holiday', ParamType.boolean], ['holidayName', ParamType.string], ['daysInMonth', ParamType.number]);
            }

            return ParamSpecs.set(ParamSpecs.remove(input, target), {path: target, type: ParamType.object, description: `Parts of ${config.field ?? 'the date'}`},
                ...fields.map(([name, type]): ParamSpec => ({path: `${target}.${name}`, type: type})));
        }

        let type = ParamType.string;

        if (config.operation === DateOperation.between || config.format === 'ms') {
            type = ParamType.number;
        } else if (config.format === undefined || config.format === 'iso') {
            type = ParamType.date;
        }

        return ParamSpecs.set(ParamSpecs.remove(input, target), {path: target, type: type, description: config.operation});
    }

    public compile(config: DateTimeConfig): DateTimeConfig {
        const issues: string[] = [];

        if (config.operation !== DateOperation.now && (config.field ?? '') === '') {
            issues.push(`field: required for ${config.operation}`);
        }

        if (config.operation === DateOperation.between && (config.to ?? '') === '') {
            issues.push('to: required for between');
        }

        if ((config.operation === DateOperation.add || config.operation === DateOperation.subtract) && config.amount === undefined && (config.amountFrom ?? '') === '') {
            issues.push(`amount or amountFrom: required for ${config.operation}`);
        }

        if (config.operation === DateOperation.format && (config.format ?? '') === '') {
            issues.push('format: required for format, e.g. dd.MM.yyyy');
        }

        if (config.timezone !== undefined && config.timezone !== '' && !ZonedTime.isZone(config.timezone)) {
            issues.push(`timezone: unknown time zone "${config.timezone}"`);
        }

        if (config.region !== undefined && config.region !== '' && !Holidays.STATES.includes(config.region.toUpperCase())) {
            issues.push(`region: one of ${Holidays.STATES.join(', ')}`);
        }

        for (const [name, path] of [['field', config.field], ['target', config.target], ['to', config.to], ['amountFrom', config.amountFrom]] as const) {
            if (path !== undefined && path !== '') {
                try {
                    ParamPath.parse(path);
                } catch (e) {
                    issues.push(`${name}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    /**
     * Parts of a date on the wall clock.
     * @param {number} ms
     * @param {string} [zone]
     * @returns {Record<string, unknown>}
     */
    public static parts(ms: number, zone?: string): Record<string, unknown> {
        const w = DateValue.wall(ms, zone);
        const dayOfYear = Math.round((Date.UTC(w.year, w.month - 1, w.day) - Date.UTC(w.year, 0, 1)) / 86400000) + 1;

        // ISO week: the week with the Thursday
        const thursday = new Date(Date.UTC(w.year, w.month - 1, w.day + 3 - ((w.weekday + 6) % 7)));
        const week = Math.floor(Math.round((thursday.getTime() - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 86400000) / 7) + 1;

        return {
            year: w.year,
            month: w.month,
            day: w.day,
            hour: w.hour,
            minute: w.minute,
            second: w.second,
            weekday: w.weekday,
            weekdayName: DateValue.WEEKDAYS[w.weekday],
            week: week,
            quarter: Math.ceil(w.month / 3),
            dayOfYear: dayOfYear,
            ms: ms
        };
    }

    /**
     * Result of the operation.
     * @param {DateTimeConfig} config
     * @param {Params} params
     * @param {number} now
     * @returns {unknown}
     */
    public static compute(config: DateTimeConfig, params: Params, now: number): unknown {
        const zone = config.timezone === undefined || config.timezone === '' ? DateValue.UTC : config.timezone;
        const date = (path: string | undefined, name: string): number => {
            const raw = path === undefined ? undefined : ParamPath.get(params, path);
            const ms = DateValue.parse(raw, zone);

            if (ms === null) {
                throw new Error(raw === undefined ? `${name} "${path ?? ''}" is not set` : `${name} "${path ?? ''}" is no date: ${JSON.stringify(raw)}`);
            }

            return ms;
        };
        const out = (ms: number): unknown => DateValue.format(ms, config.format ?? 'iso', zone);
        const unit = config.unit ?? DateUnit.days;

        switch (config.operation) {
            case DateOperation.now:
                return out(now);

            case DateOperation.add:
            case DateOperation.subtract: {
                const raw = config.amountFrom === undefined || config.amountFrom === '' ? config.amount : Number(ParamPath.get(params, config.amountFrom));

                if (typeof raw !== 'number' || !Number.isFinite(raw)) {
                    throw new Error(`amount "${config.amountFrom ?? ''}" is not a number`);
                }

                return out(DateValue.add(date(config.field, 'date'), config.operation === DateOperation.subtract ? -raw : raw, unit, zone));
            }

            case DateOperation.format:
                return out(date(config.field, 'date'));

            case DateOperation.between:
                return DateValue.between(date(config.field, 'date'), date(config.to, 'second date'), unit, zone);

            case DateOperation.round:
                return out(DateValue.round(date(config.field, 'date'), unit, config.amount ?? 1, config.round ?? DateRound.down, zone));

            case DateOperation.parts:
                return DateTimeHandler.parts(date(config.field, 'date'), zone);

            default: {
                const ms = date(config.field, 'date');
                const parts = DateTimeHandler.parts(ms, zone);
                const holiday = Holidays.nameOf(parts.year as number, parts.month as number, parts.day as number, config.region);

                return {
                    ...parts,
                    weekend: parts.weekday === 0 || parts.weekday === 6,
                    holiday: holiday !== null,
                    holidayName: holiday,
                    daysInMonth: ZonedTime.daysInMonth(parts.year as number, parts.month as number)
                };
            }
        }
    }

    public run(ctx: RunContext, params: Params, config: DateTimeConfig): StepResult {
        try {
            return Step.next(Ports.ACTION, ParamPath.set(params, DateTimeHandler.target(config), DateTimeHandler.compute(config, params, ctx.now())));
        } catch (e) {
            return Step.next(Ports.ERROR, {...params, error: {name: 'DateError', message: e instanceof Error ? e.message : String(e)}});
        }
    }

}