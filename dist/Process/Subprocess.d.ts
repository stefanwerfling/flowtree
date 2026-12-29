import { Process } from './Process.js';
export declare class Subprocess extends Process {
    protected _parentProcessId: string | null;
    setParentProcessId(id: string | null): void;
    getParentProcessId(): string | null;
}
