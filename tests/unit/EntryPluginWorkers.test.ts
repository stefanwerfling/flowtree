// New: tests of EntryPluginWorkers (plugin entries in a worker pool, against dist)
import {existsSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import type {CredentialRef} from '../../src/Schemas/index.js';
import {Wf} from './runtimeHelpers.js';

const dist = new URL('../../dist/Node/index.js', import.meta.url);
const plugin = new URL('../fixtures/isolatedPlugin.mjs', import.meta.url);

/**
 * Worker threads load the compiled code: runs against dist/ (npm run build), skipped without.
 */
describe.skipIf(!existsSync(dist))('EntryPluginWorkers (dist)', () => {
    it('runs plugin steps in workers: event loop free, crash contained, credentials asked back, cancel', async() => {
        const node = await import(dist.href) as typeof import('../../src/Node/index.js');
        const lib = await import(new URL('../../dist/index.js', import.meta.url).href) as typeof import('../../src/index.js');
        const info = {definition: {name: 'isolated', description: '', version: '1.0.0', author: '', url: '', main: 'isolatedPlugin.mjs'}, path: ''};
        const Plugin = (await import(plugin.href) as {default: new (i: typeof info) => import('../../src/index.js').EntryPlugin;}).default;
        const own = new lib.EntryHandlerRegistry();

        new Plugin(info).registerEntries(own);

        const workers = new node.EntryPluginWorkers({main: plugin, info: info, resourceLimits: {maxOldGenerationSizeMb: 64}});
        const registry = lib.BasicHandlers.register(new lib.EntryHandlerRegistry());
        const resolved: string[] = [];

        workers.registerInto(own, registry);
        await workers.start();

        try {
            const rt = new lib.WorkflowRuntime({
                handlers: registry,
                credentials: {
                    has: (): boolean => true,
                    resolve: async(ref: CredentialRef): Promise<import('../../src/index.js').Secret> => {
                        resolved.push(ref.id);

                        return new lib.Secret(`value-of-${ref.id}`);
                    }
                }
            });
            const wf = (type: string, settings?: Record<string, unknown>): void => {
                rt.loadDefinition(new Wf(type).entry('s', 'Start').entry('x', type, {}, settings).entry('e', 'End').chain('s', 'x', 'e').build());
            };

            wf('Hog');
            wf('Echo');
            wf('Crash', {retry: {max: 0, delay: 0}});
            wf('Sleep', {timeout: 50});

            const secretDef = new Wf('UseSecret').entry('s', 'Start').entry('x', 'UseSecret').entry('e', 'End').chain('s', 'x', 'e').build();

            secretDef.entries[1].credentials = {api: {id: 'c1', type: 'token'}};
            rt.loadDefinition(secretDef);

            // a 150 ms busy step does not block this thread
            let ticks = 0;
            const timer = setInterval((): void => {
                ticks++;
            }, 10);
            const hog = await rt.run(rt.create('Hog', {params: {ms: 150}}));

            clearInterval(timer);
            expect(hog.status).toBe(lib.ProcessStatus.ended);
            expect(hog.result).toMatchObject({remote: true});
            expect(hog.result?.thread).toBeGreaterThan(0);
            expect(ticks).toBeGreaterThan(5);

            // class handler: methods on the prototype survive the wrap
            const echo = await rt.run(rt.create('Echo', {params: {a: 1}}));

            expect(echo.result).toMatchObject({a: 1, echo: 'Echo', remote: true});

            // credentials: resolved here with the scope of the step, the plugin gets the value
            const secret = await rt.run(rt.create('UseSecret'));

            expect(secret.result).toMatchObject({ok: true, json: '"[redacted]"'});
            expect(resolved).toEqual(['c1']);

            // the timeout of the entry aborts the step in its worker
            const sleep = await rt.run(rt.create('Sleep'));

            expect(sleep.tokens[0].stop?.message).toMatch(/timed out after 50 ms/u);
            await new Promise<void>((resolve: () => void): void => {
                setTimeout(resolve, 20);
            });
            expect(workers.running()).toBe(0);

            // a crash fails the step, the worker is replaced
            const crash = await rt.run(rt.create('Crash'));

            expect(crash.tokens[0].stop?.message).toMatch(/worker exited/u);
            await new Promise<void>((resolve: () => void): void => {
                setTimeout(resolve, 300);
            });

            const again = await rt.run(rt.create('Hog', {params: {ms: 1}}));

            expect(again.status).toBe(lib.ProcessStatus.ended);
        } finally {
            await workers.close();
        }
    });
});