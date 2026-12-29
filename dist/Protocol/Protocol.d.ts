import type { Schema } from 'vts';
export declare class Protocol {
    static readonly VERSION = 1;
    static assert<T>(schema: Schema<T>, data: unknown, what: string): T;
}
