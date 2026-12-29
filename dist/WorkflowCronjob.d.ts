import { Cronjob } from './Core/index.js';
export declare class WorkflowCronjob extends Cronjob {
    exec(): boolean;
    execAsync(): Promise<boolean>;
}
