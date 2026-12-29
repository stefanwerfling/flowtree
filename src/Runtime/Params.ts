// New: params type of the token runtime

/**
 * Params of a token (plain JSON data, never mutated in place by the runtime).
 */
export type Params = Readonly<Record<string, unknown>>;