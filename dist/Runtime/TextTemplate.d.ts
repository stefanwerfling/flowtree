export type TemplateScope = {
    readonly params: Readonly<Record<string, unknown>>;
    readonly meta?: Readonly<Record<string, unknown>>;
    readonly process?: Readonly<Record<string, unknown>>;
};
export declare class TextTemplate {
    static readonly PATTERN: RegExp;
    static readonly SINGLE: RegExp;
    static readonly ROOTS: readonly string[];
    static has(template: string): boolean;
    static lookup(path: string, scope: TemplateScope): unknown;
    static text(value: unknown): string;
    static render(template: string, scope: TemplateScope): string;
    static value(value: unknown, scope: TemplateScope): unknown;
}
