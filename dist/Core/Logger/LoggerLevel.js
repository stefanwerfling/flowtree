export class LoggerLevel {
    static OFF = -1;
    static FINEST = 0;
    static FINER = 1;
    static FINE = 2;
    static CONFIG = 10;
    static INFO = 20;
    static WARNING = 30;
    static SEVERE = 80;
    static ALL = 99;
    static getName(level) {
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
//# sourceMappingURL=LoggerLevel.js.map