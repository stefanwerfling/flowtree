import { Logger } from './Logger/Logger.js';
import { Time } from './Time.js';
export declare class Cronjob {
    protected _id: string;
    protected _activ: boolean;
    protected _nextRunDate: Time | null;
    protected _priority: number;
    constructor(id?: string | null);
    protected _getLogger(): Logger;
    getId(): string;
    getNextRunDate(): Time | null;
    setNextRunDate(date: Time | null): void;
    isDue(now?: number): boolean;
    isActiv(): boolean;
    setActiv(activ?: boolean): void;
    getPriority(): number;
    setPriority(priority: number): void;
    exec(): boolean;
    protected _updateNextRunDate(): void;
}
