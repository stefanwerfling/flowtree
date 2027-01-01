import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, DateOperation, DateRound, DateUnit, ParamType, SchemaDateTimeConfig } from '../Schemas/index.js';
import { ZonedTime } from '../Trigger/ZonedTime.js';
import { DateValue } from './DateValue.js';
import { Holidays } from './Holidays.js';
export class DateTimeHandler {
    static TYPE = 'DateTime';
    type = DateTimeHandler.TYPE;
    version = 1;
    category = 'date';
    configSchema = SchemaDateTimeConfig;
    configHints = [
        { path: 'operation', label: 'Operation' },
        { path: 'field', label: 'Date', widget: ConfigWidget.path },
        { path: 'target', label: 'Result to', widget: ConfigWidget.path },
        { path: 'amount', label: 'Number of units' },
        { path: 'amountFrom', label: 'Amount from', widget: ConfigWidget.path },
        { path: 'unit', label: 'Unit' },
        { path: 'to', label: 'Second date', widget: ConfigWidget.path },
        { path: 'round', label: 'Round' },
        { path: 'format', label: 'Format' },
        { path: 'timezone', label: 'Time zone' },
        { path: 'region', label: 'State for holidays' }
    ];
    docs = [
        'Works with dates (ISO texts like `2027-01-31T08:00:00Z`, `31.01.2027 08:00`, or Unix ms):',
        '',
        '- *now*; *add* / *subtract* units (months keep the day or take the last day of the month)',
        '- *format* with a pattern like `dd.MM.yyyy HH:mm` (`EEEE` weekday), or `iso` / `ms`',
        '- *parts*: year, month, day, hour, ..., weekday, week, quarter; *info*: parts + weekend + German holiday (state e.g. `BY`)',
        '- *between*: the span to a second date in a unit; *round* down / up / to the nearest unit',
        '',
        'Times of day use the time zone (default UTC). **Ports:** `action`, `error` (no date; `error.message`).'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }, { name: Ports.ERROR }];
    }
    static target(config) {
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
    params(config, input, port) {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, { path: 'error.message', type: ParamType.string, description: 'Why the value is no date' });
        }
        const target = DateTimeHandler.target(config);
        if (config.operation === DateOperation.parts || config.operation === DateOperation.info) {
            const fields = [['year', ParamType.number], ['month', ParamType.number], ['day', ParamType.number],
                ['hour', ParamType.number], ['minute', ParamType.number], ['second', ParamType.number], ['weekday', ParamType.number],
                ['weekdayName', ParamType.string], ['week', ParamType.number], ['quarter', ParamType.number], ['dayOfYear', ParamType.number], ['ms', ParamType.number]];
            if (config.operation === DateOperation.info) {
                fields.push(['weekend', ParamType.boolean], ['holiday', ParamType.boolean], ['holidayName', ParamType.string], ['daysInMonth', ParamType.number]);
            }
            return ParamSpecs.set(ParamSpecs.remove(input, target), { path: target, type: ParamType.object, description: `Parts of ${config.field ?? 'the date'}` }, ...fields.map(([name, type]) => ({ path: `${target}.${name}`, type: type })));
        }
        let type = ParamType.string;
        if (config.operation === DateOperation.between || config.format === 'ms') {
            type = ParamType.number;
        }
        else if (config.format === undefined || config.format === 'iso') {
            type = ParamType.date;
        }
        return ParamSpecs.set(ParamSpecs.remove(input, target), { path: target, type: type, description: config.operation });
    }
    compile(config) {
        const issues = [];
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
        for (const [name, path] of [['field', config.field], ['target', config.target], ['to', config.to], ['amountFrom', config.amountFrom]]) {
            if (path !== undefined && path !== '') {
                try {
                    ParamPath.parse(path);
                }
                catch (e) {
                    issues.push(`${name}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    static parts(ms, zone) {
        const w = DateValue.wall(ms, zone);
        const dayOfYear = Math.round((Date.UTC(w.year, w.month - 1, w.day) - Date.UTC(w.year, 0, 1)) / 86400000) + 1;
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
    static compute(config, params, now) {
        const zone = config.timezone === undefined || config.timezone === '' ? DateValue.UTC : config.timezone;
        const date = (path, name) => {
            const raw = path === undefined ? undefined : ParamPath.get(params, path);
            const ms = DateValue.parse(raw, zone);
            if (ms === null) {
                throw new Error(raw === undefined ? `${name} "${path ?? ''}" is not set` : `${name} "${path ?? ''}" is no date: ${JSON.stringify(raw)}`);
            }
            return ms;
        };
        const out = (ms) => DateValue.format(ms, config.format ?? 'iso', zone);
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
                const holiday = Holidays.nameOf(parts.year, parts.month, parts.day, config.region);
                return {
                    ...parts,
                    weekend: parts.weekday === 0 || parts.weekday === 6,
                    holiday: holiday !== null,
                    holidayName: holiday,
                    daysInMonth: ZonedTime.daysInMonth(parts.year, parts.month)
                };
            }
        }
    }
    run(ctx, params, config) {
        try {
            return Step.next(Ports.ACTION, ParamPath.set(params, DateTimeHandler.target(config), DateTimeHandler.compute(config, params, ctx.now())));
        }
        catch (e) {
            return Step.next(Ports.ERROR, { ...params, error: { name: 'DateError', message: e instanceof Error ? e.message : String(e) } });
        }
    }
}
//# sourceMappingURL=DateTimeHandler.js.map