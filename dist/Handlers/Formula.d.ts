export type FormulaNode = {
    kind: 'number';
    value: number;
} | {
    kind: 'param';
    path: string;
} | {
    kind: 'unary';
    op: '-' | '+';
    arg: FormulaNode;
} | {
    kind: 'binary';
    op: '+' | '-' | '*' | '/' | '%' | '^';
    left: FormulaNode;
    right: FormulaNode;
} | {
    kind: 'call';
    name: string;
    args: FormulaNode[];
};
type Token = {
    kind: 'number';
    value: number;
    at: number;
} | {
    kind: 'name';
    value: string;
    at: number;
} | {
    kind: 'op';
    value: string;
    at: number;
};
export declare class Formula {
    protected readonly _text: string;
    static readonly FUNCTIONS: Readonly<Record<string, readonly [number, number, (...a: number[]) => number]>>;
    static readonly MAX_LENGTH = 2000;
    protected _tokens: Token[];
    protected _pos: number;
    protected constructor(_text: string);
    static parse(text: string): FormulaNode;
    static params(node: FormulaNode): string[];
    static evaluate(node: FormulaNode, params: unknown): number;
    static round(value: number, decimals?: number): number;
    protected static _eval(node: FormulaNode, params: unknown): number;
    protected _lex(): Token[];
    protected _is(op: string): boolean;
    protected _expect(op: string): void;
    protected _sum(): FormulaNode;
    protected _product(): FormulaNode;
    protected _unary(): FormulaNode;
    protected _power(): FormulaNode;
    protected _atom(): FormulaNode;
}
export {};
