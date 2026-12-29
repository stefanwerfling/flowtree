import { ConditionOperator } from '../Schemas/index.js';
export declare class Compare {
    static equal(a: unknown, b: unknown, ignoreCase?: boolean): boolean;
    static test(op: ConditionOperator, value: unknown, expected: unknown, ignoreCase?: boolean): boolean;
    protected static _order(op: ConditionOperator, a: unknown, b: unknown): boolean;
}
