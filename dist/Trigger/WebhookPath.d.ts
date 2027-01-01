export declare class WebhookPath {
    static readonly SEGMENT: RegExp;
    static readonly PARAM: RegExp;
    static normalize(path: string): string;
    static check(path: string): string | null;
    static match(pattern: string, path: string): Record<string, string> | null;
    static fixedSegments(pattern: string): number;
}
