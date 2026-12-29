import { Cronjob } from './Core/index.js';
import { WorkflowManager } from './WorkflowManager.js';
export class WorkflowCronjob extends Cronjob {
    exec() {
        super.exec();
        const activProcesses = WorkflowManager.getInstance().getProcessList().getActivProcesses();
        this._getLogger().info(`activ processes found count: ${activProcesses.length}`);
        for (const process of activProcesses) {
            process.execute();
        }
        return false;
    }
    async execAsync() {
        super.exec();
        const activProcesses = WorkflowManager.getInstance().getProcessList().getActivProcesses();
        this._getLogger().info(`activ processes found count: ${activProcesses.length}`);
        for (const process of activProcesses) {
            await process.executeAsync();
        }
        return false;
    }
}
//# sourceMappingURL=WorkflowCronjob.js.map