export class Secret {
    static REDACTED = '[redacted]';
    #value;
    constructor(value) {
        this.#value = value;
    }
    reveal() {
        return this.#value;
    }
    toJSON() {
        return Secret.REDACTED;
    }
    toString() {
        return Secret.REDACTED;
    }
    [Symbol.for('nodejs.util.inspect.custom')]() {
        return `Secret(${Secret.REDACTED})`;
    }
}
//# sourceMappingURL=Secret.js.map