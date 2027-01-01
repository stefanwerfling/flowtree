import { ParamPath } from '../Runtime/ParamPath.js';
export class Formula {
    _text;
    static FUNCTIONS = {
        min: [1, Infinity, Math.min],
        max: [1, Infinity, Math.max],
        round: [1, 2, (v, d = 0) => Formula.round(v, d)],
        floor: [1, 1, Math.floor],
        ceil: [1, 1, Math.ceil],
        abs: [1, 1, Math.abs],
        sqrt: [1, 1, Math.sqrt]
    };
    static MAX_LENGTH = 2000;
    _tokens = [];
    _pos = 0;
    constructor(_text) {
        this._text = _text;
    }
    static parse(text) {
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
    static params(node) {
        switch (node.kind) {
            case 'param':
                return [node.path];
            case 'unary':
                return Formula.params(node.arg);
            case 'binary':
                return [...new Set([...Formula.params(node.left), ...Formula.params(node.right)])];
            case 'call':
                return [...new Set(node.args.flatMap((a) => Formula.params(a)))];
            default:
                return [];
        }
    }
    static evaluate(node, params) {
        const value = Formula._eval(node, params);
        if (!Number.isFinite(value)) {
            throw new Error('the result is not a finite number (division by zero?)');
        }
        return value;
    }
    static round(value, decimals = 0) {
        const factor = 10 ** Math.trunc(decimals);
        const scaled = Math.abs(value) * factor;
        return Math.sign(value) * Math.round(scaled + (Number.EPSILON * scaled)) / factor;
    }
    static _eval(node, params) {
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
                return fn[2](...node.args.map((a) => Formula._eval(a, params)));
            }
        }
    }
    _lex() {
        const tokens = [];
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
                tokens.push({ kind: 'number', value: Number(number[0]), at: i });
                i += number[0].length;
                continue;
            }
            const name = /^[A-Za-z_$][\w$]*(?:(?:\.[A-Za-z_$][\w$]*)|(?:\[\d+\]))*/u.exec(text.slice(i));
            if (name !== null) {
                tokens.push({ kind: 'name', value: name[0], at: i });
                i += name[0].length;
                continue;
            }
            if ('+-*/%^(),'.includes(ch)) {
                tokens.push({ kind: 'op', value: ch, at: i });
                i++;
                continue;
            }
            throw new Error(`unexpected "${ch}" at ${i + 1}`);
        }
        return tokens;
    }
    _is(op) {
        const token = this._tokens[this._pos];
        return token?.kind === 'op' && token.value === op;
    }
    _expect(op) {
        if (!this._is(op)) {
            const token = this._tokens[this._pos];
            throw new Error(token === undefined ? `"${op}" missing at the end` : `"${op}" expected at ${token.at + 1}`);
        }
        this._pos++;
    }
    _sum() {
        let node = this._product();
        while (this._is('+') || this._is('-')) {
            const op = this._tokens[this._pos++].value;
            node = { kind: 'binary', op: op, left: node, right: this._product() };
        }
        return node;
    }
    _product() {
        let node = this._unary();
        while (this._is('*') || this._is('/') || this._is('%')) {
            const op = this._tokens[this._pos++].value;
            node = { kind: 'binary', op: op, left: node, right: this._unary() };
        }
        return node;
    }
    _unary() {
        if (this._is('-') || this._is('+')) {
            const op = this._tokens[this._pos++].value;
            return { kind: 'unary', op: op, arg: this._unary() };
        }
        return this._power();
    }
    _power() {
        const base = this._atom();
        if (this._is('^')) {
            this._pos++;
            return { kind: 'binary', op: '^', left: base, right: this._unary() };
        }
        return base;
    }
    _atom() {
        const token = this._tokens[this._pos];
        if (token === undefined) {
            throw new Error('the formula ends too early');
        }
        if (token.kind === 'number') {
            this._pos++;
            return { kind: 'number', value: token.value };
        }
        if (token.kind === 'name') {
            this._pos++;
            if (!this._is('(')) {
                return { kind: 'param', path: token.value };
            }
            const fn = Formula.FUNCTIONS[token.value];
            if (fn === undefined) {
                throw new Error(`unknown function "${token.value}" at ${token.at + 1} (${Object.keys(Formula.FUNCTIONS).join(', ')})`);
            }
            this._pos++;
            const args = [];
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
            return { kind: 'call', name: token.value, args: args };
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
//# sourceMappingURL=Formula.js.map