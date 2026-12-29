// New: credential value that never serializes

/**
 * Secret - wraps a credential value. JSON, string conversion and Node's inspect all print "[redacted]";
 * only reveal() returns the value. Handlers must not copy revealed values into params or global data.
 */
export class Secret {

    public static readonly REDACTED = '[redacted]';

    readonly #value: unknown;

    /**
     * Constructor.
     * @param {unknown} value
     */
    public constructor(value: unknown) {
        this.#value = value;
    }

    /**
     * The value.
     * @returns {T}
     */
    public reveal<T = unknown>(): T {
        return this.#value as T;
    }

    public toJSON(): string {
        return Secret.REDACTED;
    }

    public toString(): string {
        return Secret.REDACTED;
    }

    public [Symbol.for('nodejs.util.inspect.custom')](): string {
        return `Secret(${Secret.REDACTED})`;
    }

}