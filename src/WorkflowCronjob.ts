// Ported from PHP: Workflow/WorkflowCronjob.php
import {Cronjob} from './Core/index.js';
import {WorkflowManager} from './WorkflowManager.js';

/**
 * WorkflowCronjob - executes all active (not ended) processes of the WorkflowManager.
 */
export class WorkflowCronjob extends Cronjob {

    /**
     * Execute all active processes synchronously.
     * @returns {boolean} always false (like the PHP original)
     */
    public override exec(): boolean {
        super.exec();

        const activProcesses = WorkflowManager.getInstance().getProcessList().getActivProcesses();

        this._getLogger().info(`activ processes found count: ${activProcesses.length}`);

        for (const process of activProcesses) {
            process.execute();
        }

        return false;
    }

    /**
     * Execute all active processes, awaiting async entries (one after another).
     * @returns {Promise<boolean>} always false
     */
    public async execAsync(): Promise<boolean> {
        super.exec();

        const activProcesses = WorkflowManager.getInstance().getProcessList().getActivProcesses();

        this._getLogger().info(`activ processes found count: ${activProcesses.length}`);

        for (const process of activProcesses) {
            // eslint-disable-next-line no-await-in-loop
            await process.executeAsync();
        }

        return false;
    }

}