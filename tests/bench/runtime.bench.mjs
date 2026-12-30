// New: runtime benchmarks against dist/ (npm run build && npm run bench), targets in docs/runtime-api.md §11
import {WorkflowRuntime} from '../../dist/index.js';

const def = (id, entries, edges) => ({format: 2, id: id, version: 1, name: id, entries: entries, edges: edges});
const entry = (id, type, config = {}) => ({id: id, type: type, typeVersion: 1, config: config});
const edge = (from, port, to) => ({from: {entry: from, port: port}, to: {entry: to}});
const chainIds = ['s', ...Array.from({length: 100}, (_v, i) => `n${i}`), 'e'];

const rt = new WorkflowRuntime({limits: {maxSteps: 100_000}});

rt.loadDefinition(def('sj',
    [entry('s', 'Start'), entry('sp', 'Split', {field: 'list'}), entry('x', 'Set', {values: {done: true}}), entry('j', 'Join', {merge: 'array'}), entry('e', 'End')],
    [edge('s', 'action', 'sp'), edge('sp', 'item', 'x'), edge('x', 'action', 'j'), edge('j', 'action', 'e')]));
rt.loadDefinition(def('chain',
    chainIds.map((id, i) => entry(id, i === 0 ? 'Start' : (i === chainIds.length - 1 ? 'End' : 'NoOp'))),
    chainIds.slice(1).map((id, i) => edge(chainIds[i], 'action', id))));

const list = Array.from({length: 1000}, (_v, i) => i);

const measure = async(label, runs, fn, steps, target) => {
    for (let i = 0; i < Math.min(100, runs); i++) {
        await fn();
    }

    const t = process.hrtime.bigint();

    for (let i = 0; i < runs; i++) {
        await fn();
    }

    const ms = Number(process.hrtime.bigint() - t) / 1e6 / runs;
    const value = steps === 1 ? `${ms.toFixed(3)} ms` : `${(ms * 1000 / steps).toFixed(3)} µs/step`;

    console.log(`${label.padEnd(34)} ${value.padStart(14)}   target ${target}`);
};

await measure('split 1,000 + join   runSync', 500, () => rt.runSync(rt.create('sj', {params: {list: list}})), 1, '<= 1 ms');
await measure('split 1,000 + join   run', 500, () => rt.run(rt.create('sj', {params: {list: list}})), 1, '<= 1.5 ms');
await measure('chain of 102 steps   runSync', 5000, () => rt.runSync(rt.create('chain')), chainIds.length, '<= 0.3 µs/step');
await measure('chain of 102 steps   run', 5000, () => rt.run(rt.create('chain')), chainIds.length, '<= 0.4 µs/step');
