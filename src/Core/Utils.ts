// New: replaces the parts of logictree's Utils used by flowtree (flowtree has no logictree dependency)
/**
 * Utils - small helpers.
 */
export class Utils {

    /**
     * New UUID (PHP: Ultis::getPHPUuid()). Web Crypto, so the module also runs in browsers.
     * @returns {string}
     */
    public static getPHPUuid(): string {
        return globalThis.crypto.randomUUID();
    }

    /**
     * Replace %s / %d / %% in a message (subset of PHP vsprintf used for exception messages).
     * @param {string} format
     * @param {unknown[]} args
     * @returns {string}
     */
    public static vsprintf(format: string, args: readonly unknown[]): string {
        let index = 0;

        return format.replace(/%([%sd])/gu, (match: string, type: string): string => {
            if (type === '%') {
                return '%';
            }

            if (index >= args.length) {
                return match;
            }

            const arg = args[index++];

            return type === 'd' ? String(Math.trunc(Number(arg))) : String(arg);
        });
    }

}