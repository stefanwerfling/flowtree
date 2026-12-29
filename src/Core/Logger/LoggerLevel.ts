// New: replaces logictree's LoggerLevel (flowtree has no logictree dependency)

/**
 * LoggerLevel - numeric levels (higher = more important), same values as logictree.
 */
export class LoggerLevel {

    public static readonly OFF = -1;
    public static readonly FINEST = 0;
    public static readonly FINER = 1;
    public static readonly FINE = 2;
    public static readonly CONFIG = 10;
    public static readonly INFO = 20;
    public static readonly WARNING = 30;
    public static readonly SEVERE = 80;
    public static readonly ALL = 99;

    /**
     * Name of a level ('LEVEL<n>' for unknown values).
     * @param {number} level
     * @returns {string}
     */
    public static getName(level: number): string {
        switch (level) {
            case LoggerLevel.FINEST: return 'FINEST';
            case LoggerLevel.FINER: return 'FINER';
            case LoggerLevel.FINE: return 'FINE';
            case LoggerLevel.CONFIG: return 'CONFIG';
            case LoggerLevel.INFO: return 'INFO';
            case LoggerLevel.WARNING: return 'WARNING';
            case LoggerLevel.SEVERE: return 'SEVERE';
            default: return `LEVEL${level}`;
        }
    }

}