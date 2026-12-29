// Handler module for the WorkerPool test (loaded in worker threads)
import {threadId} from 'node:worker_threads';

export const register = (registry) => {
    registry.register({
        type: 'Heavy',
        version: 1,
        outputs: () => [{name: 'action'}],
        run: (ctx, params) => {
            if (params.crash === true) {
                process.exit(3);
            }

            let sum = 0;

            for (let i = 0; i < Number(params.n ?? 1000); i++) {
                sum += i;
            }

            return {kind: 'emit', outputs: [{port: 'action', params: {...params, sum: sum, thread: threadId, remote: ctx.remote}}]};
        }
    });
};
