export interface IImportJson<T = Record<string, unknown>> {
    fromJson(data: T): void;
}
