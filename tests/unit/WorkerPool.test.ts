// New: tests of WorkerPool (steps in worker threads, against dist)
import {existsSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const dist = new URL('../../dist/Node/index.js', import.meta.url);
const fixture = new URL('../fixtures/workerHandlers.mjs', import.meta.url);

/**
 * Worker threads load the compiled code: runs against dist/ (npm run build), skipped without.
 */
describe.skipIf(!existsSync(dist))('WorkerPool (dist)', () => {
    it('runs routed steps in worker threads and replaces crashed workers', async() => {
        const {WorkerPool} = await import(dist.href) as typeof import('../../src/Node/index.js');
        const lib = await import(new URL('../../dist/index.js', import.meta.url).href) as typeof import('../../src/index.js');
        const pool = new WorkerPool({module: fixture, size: 2});

        await pool.start();

        try {
            const router = new lib.PlacementRouter({
                self: 'main',
                nodes: (): ReturnType<typeof pool.info>[] => [pool.info({Heavy: [1]})]
            });
            const rt = new lib.WorkflowRuntime({nodeId: 'main', router: router, capabilities: router, remote: pool});
            const def = new (await import('./runtimeHelpers.js')).Wf().entry('s', 'Start').entry('h', 'Heavy', {}, {retry: {max: 1, delay: 0}}).entry('e', 'End')
            .chain('s', 'h', 'e').build();

            rt.loadDefinition(def);

            const states = await Promise.all([1, 2, 3, 4].map(async(n: number) => rt.run(rt.create('wf', {params: {n: n * 1000}}))));

            for (const [i, state] of states.entries()) {
                expect(state.status).toBe(lib.ProcessStatus.ended);
                expect(state.result).toMatchObject({sum: ((i + 1) * 1000) * (((i + 1) * 1000) - 1) / 2, remote: true});
                expect(state.result?.thread).toBeGreaterThan(0);
            }

            const crashed = await rt.run(rt.create('wf', {params: {crash: true}}));

            expect(crashed.tokens[0].stop?.reason).toBe(lib.StopReason.error);
            expect(crashed.tokens[0].stop?.message).toMatch(/worker exited/u);

            await new Promise<void>((resolve: () => void): void => {
                setTimeout(resolve, 200);
            });

            const again = await rt.run(rt.create('wf', {params: {n: 10}}));

            expect(again.result?.sum).toBe(45);
        } finally {
            await pool.close();
        }
    });
});