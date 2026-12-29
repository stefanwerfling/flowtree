// New: replaces logictree's IExportJson (flowtree has no logictree dependency)

/**
 * IExportJson - export to a JSON-serializable plain object (JSON.stringify at the edge).
 * @template T plain data type
 */
export interface IExportJson<T = Record<string, unknown>> {

    /**
     * Export.
     * @returns {T}
     */
    toJson(): T;
}