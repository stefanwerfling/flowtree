import { ConditionOperator } from '../Schemas/index.js';
export class Compare {
    static equal(a, b, ignoreCase = false) {
        if (typeof a === 'object' || typeof b === 'object') {
            return JSON.stringify(a) === JSON.stringify(b);
        }
        const sa = String(a);
        const sb = String(b);
        return ignoreCase ? sa.toLowerCase() === sb.toLowerCase() : sa === sb;
    }
    static test(op, value, expected, ignoreCase = false) {
        switch (op) {
            case ConditionOperator.eq:
                return value !== undefined && Compare.equal(value, expected, ignoreCase);
            case ConditionOperator.ne:
                return value === undefined || !Compare.equal(value, expected, ignoreCase);
            case ConditionOperator.gt:
            case ConditionOperator.gte:
            case ConditionOperator.lt:
            case ConditionOperator.lte:
                return Compare._order(op, value, expected);
            case ConditionOperator.exists:
                return value !== undefined && value !== null;
            case ConditionOperator.empty:
                return value === undefined || value === null || value === '' ||
                    (Array.isArray(value) && value.length === 0) ||
                    (typeof value === 'object' && Object.keys(value).length === 0);
            case ConditionOperator.in:
                return Array.isArray(expected) && expected.some((e) => Compare.equal(value, e, ignoreCase));
            case ConditionOperator.contains:
                if (Array.isArray(value)) {
                    return value.some((e) => Compare.equal(e, expected, ignoreCase));
                }
                if (typeof value === 'string') {
                    return ignoreCase ? value.toLowerCase().includes(String(expected).toLowerCase()) : value.includes(String(expected));
                }
                return false;
            case ConditionOperator.regex:
                return typeof value === 'string' && new RegExp(String(expected), ignoreCase ? 'iu' : 'u').test(value);
        }
        return false;
    }
    static _order(op, a, b) {
        if (a === undefined || a === null || b === undefined || b === null) {
            return false;
        }
        const na = Number(a);
        const nb = Number(b);
        let cmp;
        if (Number.isNaN(na) || Number.isNaN(nb)) {
            cmp = String(a).localeCompare(String(b));
        }
        else {
            cmp = na - nb;
        }
        switch (op) {
            case ConditionOperator.gt:
                return cmp > 0;
            case ConditionOperator.gte:
                return cmp >= 0;
            case ConditionOperator.lt:
                return cmp < 0;
            default:
                return cmp <= 0;
        }
    }
}
//# sourceMappingURL=Compare.js.map