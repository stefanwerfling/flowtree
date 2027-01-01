// New: safe formula parser of the Calculate entry (no code, like the math entry of format 1)
import {ParamPath} from '../Runtime/ParamPath.js';

/**
 * Node of a parsed formula.
 */
export type FormulaNode =
    {kind: 'number'; value: number;} |
    {kind: 'param'; path: string;} |
    {kind: 'unary'; op: '-' | '+'; arg: FormulaNode;} |
    {kind: 'binary'; op: '+' | '-' | '*' | '/' | '%' | '^'; left: FormulaNode; right: FormulaNode;} |
    {kind: 'call'; name: string; args: FormulaNode[];};

/**
 * Token of the lexer.
 */
type Token = {kind: 'number'; value: number; at: number;} | {kind: 'name'; value: string; at: number;} | {kind: 'op'; value: string; at: number;};

/**
 * Formula - arithmetic with params, parsed once (compile) and evaluated per run: numbers, param paths
 * (`order.total`, `items[0].price`), + - * / % ^ (power, right associative), brackets, unary minus and the
 * functions of FUNCTIONS. No other names, no code. Evaluation fails on a missing or non-numeric param and on a
 * result that is not a finite number (e.g. division by zero).
 */
export class Formula {

    /**
     * Functions: name -> [min args, max args, implementation].
     */
    public static readonly FUNCTIONS: Readonly<Record<string, readonly [number, number, (...a: number[]) => number]>> = {
        min: [1, Infinity, Math.min],
        max: [1, Infinity, Math.max],
        round: [1, 2, (v: number, d: number = 0): number => Formula.round(v, d)],
        floor: [1, 1, Math.floor],
        ceil: [1, 1, Math.ceil],
        abs: [1, 1, Math.abs],
        sqrt: [1, 1, Math.sqrt]
    };

    /**
     * Max. length of a formula.
     */
    public static readonly MAX_LENGTH = 2000;

    /**
     * Tokens.
     * @protected
     */
    protected _tokens: Token[] = [];

    /**
     * Position in the tokens.
     * @protected
     */
    protected _pos: number = 0;

    /**
     * Constructor.
     * @param {string} _text
     * @protected
     */
    protected constructor(protected readonly _text: string) {
    }

    /**
     * Parse a formula (throws with the position of the problem).
     * @param {string} text
     * @returns {FormulaNode}
     */
    public static parse(text: string): FormulaNode {
        if (text.length > Formula.MAX_LENGTH) {
            throw new Error(`formula longer than ${Formula.MAX_LENGTH} characters`);
        }

        const parser = new Formula(text);

        parser._tokens = parser._lex();

        if (parser._tokens.length === 0) {
            throw new Error('enter a formula, e.g. price * count');
        }

        const node = parser._sum();

        if (parser._pos < parser._tokens.length) {
            throw new Error(`unexpected "${String(parser._tokens[parser._pos].value)}" at ${parser._tokens[parser._pos].at + 1}`);
        }

        return node;
    }

    /**
     * Param paths used by a formula.
     * @param {FormulaNode} node
     * @returns {string[]}
     */
    public static params(node: FormulaNode): string[] {
        switch (node.kind) {
            case 'param':
                return [node.path];

            case 'unary':
                return Formula.params(node.arg);

            case 'binary':
                return [...new Set([...Formula.params(node.left), ...Formula.params(node.right)])];

            case 'call':
                return [...new Set(node.args.flatMap((a: FormulaNode): string[] => Formula.params(a)))];

            default:
                return [];
        }
    }

    /**
     * Evaluate a parsed formula.
     * @param {FormulaNode} node
     * @param {unknown} params
     * @returns {number}
     */
    public static evaluate(node: FormulaNode, params: unknown): number {
        const value = Formula._eval(node, params);

        if (!Number.isFinite(value)) {
            throw new Error('the result is not a finite number (division by zero?)');
        }

        return value;
    }

    /**
     * Round half away from zero to decimals.
     * @param {number} value
     * @param {number} decimals
     * @returns {number}
     */
    public static round(value: number, decimals: number = 0): number {
        const factor = 10 ** Math.trunc(decimals);
        const scaled = Math.abs(value) * factor;

        // a small epsilon against 1.005 * 100 = 100.49999
        return Math.sign(value) * Math.round(scaled + (Number.EPSILON * scaled)) / factor;
    }

    /**
     * Evaluate a node.
     * @param {FormulaNode} node
     * @param {unknown} params
     * @returns {number}
     * @protected
     */
    protected static _eval(node: FormulaNode, params: unknown): number {
        switch (node.kind) {
            case 'number':
                return node.value;

            case 'param': {
                const raw = ParamPath.get(params, node.path);
                const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;

                if (typeof value !== 'number' || Number.isNaN(value)) {
                    throw new Error(raw === undefined ? `param "${node.path}" is not set` : `param "${node.path}" is not a number`);
                }

                return value;
            }

            case 'unary': {
                const arg = Formula._eval(node.arg, params);

                return node.op === '-' ? -arg : arg;
            }

            case 'binary': {
                const a = Formula._eval(node.left, params);
                const b = Formula._eval(node.right, params);

                switch (node.op) {
                    case '+':
                        return a + b;

                    case '-':
                        return a - b;

                    case '*':
                        return a * b;

                    case '/':
                        return a / b;

                    case '%':
                        return a % b;

                    default:
                        return a ** b;
                }
            }

            default: {
                const fn = Formula.FUNCTIONS[node.name];

                return fn[2](...node.args.map((a: FormulaNode): number => Formula._eval(a, params)));
            }
        }
    }

    /**
     * Split the text into tokens.
     * @returns {Token[]}
     * @protected
     */
    protected _lex(): Token[] {
        const tokens: Token[] = [];
        const text = this._text;
        let i = 0;

        while (i < text.length) {
            const ch = text[i];

            if (/\s/u.test(ch)) {
                i++;
                continue;
            }

            const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/u.exec(text.slice(i));

            if (number !== null) {
                tokens.push({kind: 'number', value: Number(number[0]), at: i});
                i += number[0].length;
                continue;
            }

            const name = /^[A-Za-z_$][\w$]*(?:(?:\.[A-Za-z_$][\w$]*)|(?:\[\d+\]))*/u.exec(text.slice(i));

            if (name !== null) {
                tokens.push({kind: 'name', value: name[0], at: i});
                i += name[0].length;
                continue;
            }

            if ('+-*/%^(),'.includes(ch)) {
                tokens.push({kind: 'op', value: ch, at: i});
                i++;
                continue;
            }

            throw new Error(`unexpected "${ch}" at ${i + 1}`);
        }

        return tokens;
    }

    /**
     * Current token is the operator.
     * @param {string} op
     * @returns {boolean}
     * @protected
     */
    protected _is(op: string): boolean {
        const token = this._tokens[this._pos] as Token | undefined;

        return token?.kind === 'op' && token.value === op;
    }

    /**
     * Expect an operator.
     * @param {string} op
     * @protected
     */
    protected _expect(op: string): void {
        if (!this._is(op)) {
            const token = this._tokens[this._pos] as Token | undefined;

            throw new Error(token === undefined ? `"${op}" missing at the end` : `"${op}" expected at ${token.at + 1}`);
        }

        this._pos++;
    }

    /**
     * sum := product (('+' | '-') product)*
     * @returns {FormulaNode}
     * @protected
     */
    protected _sum(): FormulaNode {
        let node = this._product();

        while (this._is('+') || this._is('-')) {
            const op = this._tokens[this._pos++].value as '+' | '-';

            node = {kind: 'binary', op: op, left: node, right: this._product()};
        }

        return node;
    }

    /**
     * product := unary (('*' | '/' | '%') unary)*
     * @returns {FormulaNode}
     * @protected
     */
    protected _product(): FormulaNode {
        let node = this._unary();

        while (this._is('*') || this._is('/') || this._is('%')) {
            const op = this._tokens[this._pos++].value as '*' | '/' | '%';

            node = {kind: 'binary', op: op, left: node, right: this._unary()};
        }

        return node;
    }

    /**
     * unary := ('-' | '+') unary | power
     * @returns {FormulaNode}
     * @protected
     */
    protected _unary(): FormulaNode {
        if (this._is('-') || this._is('+')) {
            const op = this._tokens[this._pos++].value as '-' | '+';

            return {kind: 'unary', op: op, arg: this._unary()};
        }

        return this._power();
    }

    /**
     * power := atom ('^' unary)?   (right associative, -2^2 = -4)
     * @returns {FormulaNode}
     * @protected
     */
    protected _power(): FormulaNode {
        const base = this._atom();

        if (this._is('^')) {
            this._pos++;

            return {kind: 'binary', op: '^', left: base, right: this._unary()};
        }

        return base;
    }

    /**
     * atom := number | name | name '(' args ')' | '(' sum ')'
     * @returns {FormulaNode}
     * @protected
     */
    protected _atom(): FormulaNode {
        const token = this._tokens[this._pos] as Token | undefined;

        if (token === undefined) {
            throw new Error('the formula ends too early');
        }

        if (token.kind === 'number') {
            this._pos++;
            return {kind: 'number', value: token.value};
        }

        if (token.kind === 'name') {
            this._pos++;

            if (!this._is('(')) {
                return {kind: 'param', path: token.value};
            }

            const fn = Formula.FUNCTIONS[token.value] as typeof Formula.FUNCTIONS[string] | undefined;

            if (fn === undefined) {
                throw new Error(`unknown function "${token.value}" at ${token.at + 1} (${Object.keys(Formula.FUNCTIONS).join(', ')})`);
            }

            this._pos++;

            const args: FormulaNode[] = [];

            if (!this._is(')')) {
                args.push(this._sum());

                while (this._is(',')) {
                    this._pos++;
                    args.push(this._sum());
                }
            }

            this._expect(')');

            if (args.length < fn[0] || args.length > fn[1]) {
                throw new Error(`${token.value}() takes ${fn[0] === fn[1] ? fn[0] : `${fn[0]}${fn[1] === Infinity ? ' or more' : `-${fn[1]}`}`} argument(s)`);
            }

            return {kind: 'call', name: token.value, args: args};
        }

        if (token.value === '(') {
            this._pos++;

            const node = this._sum();

            this._expect(')');

            return node;
        }

        throw new Error(`unexpected "${token.value}" at ${token.at + 1}`);
    }

}