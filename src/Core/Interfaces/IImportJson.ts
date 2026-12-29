// New: replaces logictree's IImportJson (flowtree has no logictree dependency)

/**
 * IImportJson - import from the plain object produced by IExportJson.toJson() (JSON.parse at the edge).
 * @template T plain data type
 */
export interface IImportJson<T = Record<string, unknown>> {

    /**
     * Import.
     * @param {T} data
     */
    fromJson(data: T): void;
}