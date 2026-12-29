export interface IExportJson<T = Record<string, unknown>> {
    toJson(): T;
}
