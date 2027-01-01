// New: well-known port names of the token runtime

/**
 * Well-known port names. Ports are case-insensitive (compiled lower-cased, like format 1 link names).
 * The default output port is `action` (Action.LINK_ACTION) so format 1 workflows keep their link names.
 */
export const Ports = {
    IN: 'in',
    ACTION: 'action',
    ERROR: 'error',
    TIMEOUT: 'timeout',
    TRUE: 'true',
    FALSE: 'false',
    DEFAULT: 'default',
    ITEM: 'item',
    EMPTY: 'empty',
    TRYOUT: 'tryout'
} as const;