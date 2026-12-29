export declare class LoggerLevel {
    static readonly OFF = -1;
    static readonly FINEST = 0;
    static readonly FINER = 1;
    static readonly FINE = 2;
    static readonly CONFIG = 10;
    static readonly INFO = 20;
    static readonly WARNING = 30;
    static readonly SEVERE = 80;
    static readonly ALL = 99;
    static getName(level: number): string;
}
