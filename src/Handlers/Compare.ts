// New: value comparison of Condition / Switch
import {ConditionOperator} from '../Schemas/index.js';

/**
 * Compare - operators of Condition (strings compare as strings, numbers / numeric strings as numbers).
 */
export class Compare {

    /**
     * Equal (loose: 5 equals "5"; ignoreCase for strings).
     * @param {unknown} a
     * @param {unknown} b
     * @param {boolean} ignoreCase
     * @returns {boolean}
     */
    public static equal(a: unknown, b: unknown, ignoreCase: boolean = false): boolean {
        if (typeof a === 'object' || typeof b === 'object') {
            return JSON.stringify(a) === JSON.stringify(b);
        }

        const sa = String(a);
        const sb = String(b);

        return ignoreCase ? sa.toLowerCase() === sb.toLowerCase() : sa === sb;
    }

    /**
     * Apply an operator.
     * @param {ConditionOperator} op
     * @param {unknown} value value of the param (undefined if missing)
     * @param {unknown} expected
     * @param {boolean} ignoreCase
     * @returns {boolean}
     */
    public static test(op: ConditionOperator, value: unknown, expected: unknown, ignoreCase: boolean = false): boolean {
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
                return Array.isArray(expected) && expected.some((e: unknown): boolean => Compare.equal(value, e, ignoreCase));

            case ConditionOperator.contains:
                if (Array.isArray(value)) {
                    return value.some((e: unknown): boolean => Compare.equal(e, expected, ignoreCase));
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

    /**
     * Order operators.
     * @param {ConditionOperator} op
     * @param {unknown} a
     * @param {unknown} b
     * @returns {boolean}
     */
    protected static _order(op: ConditionOperator, a: unknown, b: unknown): boolean {
        if (a === undefined || a === null || b === undefined || b === null) {
            return false;
        }

        const na = Number(a);
        const nb = Number(b);
        let cmp: number;

        if (Number.isNaN(na) || Number.isNaN(nb)) {
            cmp = String(a).localeCompare(String(b));
        } else {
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