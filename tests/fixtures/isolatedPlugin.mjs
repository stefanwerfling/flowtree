// Entry plugin for the EntryPluginWorkers test (loaded in the test thread and in worker threads)
import {threadId} from 'node:worker_threads';
import {EntryPluginBase} from '../../dist/index.js';

const action = () => [{name: 'action'}];
const emit = (params) => ({kind: 'emit', outputs: [{port: 'action', params: params}]});

class EchoHandler {

    type = 'Echo';

    version = 1;

    outputs() {
        return action();
    }

    run(ctx, params) {
        return emit({...params, echo: this.type, remote: ctx.remote});
    }

}

export default class IsolatedPlugin extends EntryPluginBase {

    registerEntries(registry) {
        registry.register(new EchoHandler());

        registry.register({
            type: 'Hog',
            version: 1,
            outputs: action,
            run: (ctx, params) => {
                const end = Date.now() + Number(params.ms ?? 50);

                while (Date.now() < end) {
                    // blocks its thread
                }

                return emit({...params, thread: threadId, remote: ctx.remote});
            }
        });

        registry.register({type: 'Crash', version: 1, outputs: action, run: () => process.exit(5)});

        registry.register({
            type: 'UseSecret',
            version: 1,
            credentials: [{name: 'api', type: 'token', required: true}],
            outputs: action,
            run: async(ctx, params) => {
                const secret = await ctx.credentials.get('api');

                return emit({...params, ok: secret.reveal() === 'value-of-c1', json: JSON.stringify(secret)});
            }
        });

        registry.register({
            type: 'Sleep',
            version: 1,
            outputs: action,
            run: async(ctx) => new Promise((_resolve, reject) => {
                ctx.signal.addEventListener('abort', () => {
                    reject(ctx.signal.reason);
                });
            })
        });
    }

}
