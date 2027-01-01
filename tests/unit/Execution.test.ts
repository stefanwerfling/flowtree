// New: graph execution of the format 1 layer (branches, timeout, Connector, sub-process, guard, async)
/* eslint-disable max-classes-per-file -- test fixture classes */
import {beforeEach, describe, expect, it} from 'vitest';
import {
    Action,
    Connector,
    End,
    Entry,
    type EntryExecuteResult,
    EntryException,
    EntryExceptionNext,
    type EntryParams,
    EntryPath,
    Equal,
    FieldTo,
    Process,
    ProcessGlobalData,
    Start,
    Subprocess,
    WorkflowCronjob,
    WorkflowManager
} from '../../src/index.js';
import {Time} from '../../src/Core/Time.js';
import {addGroup, AsyncTrailAction, described, GreaterThan, linearFlow, resetManager, TrailAction} from './helpers.js';

describe('Process execution', () => {
    let manager: WorkflowManager;

    beforeEach(() => {
        manager = resetManager();
    });

    it('runs a linear flow start -> actions -> end and passes params', () => {
        const {start, end} = linearFlow(['a', 'b', 'c']);
        const process = manager.createProcess(start);

        expect(process.execute({input: 1})).toBe(true);
        expect(process.isEnd()).toBe(true);
        expect(process.getWorkflowEnd()).toBe(end);
        expect(end.getResult()).toEqual({input: 1, trail: ['a', 'b', 'c']});
        expect(end.getStatus()).toBe(Entry.STATUS_END);
        expect(start.getStatus()).toBe(Entry.STATUS_END);
        expect(process.getCurrentWorkflowEntry()).toBe(end);

        const gdata = process.getGlobalData();

        expect(gdata.getEntryExecuteCount()).toBe(5);
        expect(gdata.getTimeWorkBegin()).toBeTypeOf('number');
        expect(gdata.getTimeWorkEnd()).toBeTypeOf('number');
        expect(gdata.getTimeWork()).toBeGreaterThanOrEqual(0);
        expect(process.getProcessInfo().getCpuUsage()).toMatch(/^\d+\.\d\d$/u);

        // ended process does not run again
        expect(process.execute()).toBe(false);
    });

    it('branches on a condition (Equal: true/false, case-insensitive)', () => {
        const start = new Start();
        const equal = new Equal(null, 'status', 'paid');
        const yes = described(new TrailAction(), 'yes');
        const no = described(new TrailAction(), 'no');
        const end = new End();

        start.addLink('', equal);
        equal.addLink(Equal.LINK_TRUE, yes);
        equal.addLink(Equal.LINK_FALSE, no);
        yes.addLink('', end);
        no.addLink('', end);
        addGroup(start, equal, yes, no, end);

        manager.createProcess(start).execute({status: 'PAID'});
        expect(end.getResult().trail).toEqual(['yes']);

        manager.createProcess(start).execute({status: 'open'});
        expect(end.getResult().trail).toEqual(['no']);

        manager.createProcess(start).execute({});
        expect(end.getResult().trail).toEqual(['no']);
        expect(equal.acceptLinks()).toEqual(['false', 'true']);
    });

    it('branches on a custom condition with an entry param', () => {
        const start = new Start();
        const gt = new GreaterThan();
        const big = described(new TrailAction(), 'big');
        const small = described(new TrailAction(), 'small');
        const end = new End();

        gt.getParamList().addParamValue('limit', 100);
        start.addLink('', gt);
        gt.addLink('big', big);
        gt.addLink('small', small);
        big.addLink('', end);
        small.addLink('', end);
        addGroup(start, gt, big, small, end);

        manager.createProcess(start).execute({amount: 500});
        expect(end.getResult().trail).toEqual(['big']);
        manager.createProcess(start).execute({amount: 5});
        expect(end.getResult().trail).toEqual(['small']);
    });

    it('takes the timeout link of a condition once its timeout passed', () => {
        const start = new Start();
        const equal = new Equal(null, 'x', '1');
        const yes = described(new TrailAction(), 'yes');
        const late = described(new TrailAction(), 'late');
        const end = new End();

        start.addLink('', equal);
        equal.addLink(Equal.LINK_TRUE, yes);
        equal.addLink(Entry.LINK_TIMEOUT, late);
        yes.addLink('', end);
        late.addLink('', end);
        addGroup(start, equal, yes, late, end);

        manager.createProcess(start).execute({x: '1'});
        expect(end.getResult().trail).toEqual(['yes']);

        equal.setTimeout(new Time(Time.time() - 60));
        manager.createProcess(start).execute({x: '1'});
        expect(end.getResult().trail).toEqual(['late']);
    });

    it('renames params with FieldTo', () => {
        const start = new Start();
        const fieldTo = new FieldTo(null, {old: 'new'});
        const end = new End();

        start.addLink('', fieldTo);
        fieldTo.addLink('', end);
        addGroup(start, fieldTo, end);

        const params = {old: 'v', keep: 1};

        manager.createProcess(start).execute(params);
        expect(end.getResult()).toEqual({new: 'v', keep: 1});
        expect(params).toEqual({old: 'v', keep: 1});
    });

    it('jumps to another workflow through a Connector', () => {
        const flowB = linearFlow(['b1']);
        const start = new Start();
        const a = described(new TrailAction(), 'a1');
        const connector = new Connector();

        start.addLink('', a);
        a.addLink('', connector);
        connector.setStart(flowB.start);
        addGroup(start, a, connector);

        expect(connector.getStartId()).toBe(flowB.start.getId());

        const process = manager.createProcess(start);

        process.execute();
        expect(process.getWorkflowEnd()).toBe(flowB.end);
        expect(flowB.end.getResult().trail).toEqual(['a1', 'b1']);
    });

    it('collects groups and searches paths', () => {
        const start = new Start();
        const equal = new Equal(null, 'f', 'v');
        const yes = described(new TrailAction(), 'yes');
        const no = new FieldTo(null, {});
        const end = new End();

        start.addLink('', equal);
        equal.addLink(Equal.LINK_TRUE, yes);
        equal.addLink(Equal.LINK_FALSE, no);
        yes.addLink('', end);
        no.addLink('', end);

        const group = addGroup(start, equal, yes, no, end);
        const other = linearFlow(['x']);

        expect(group.getId()).toBe(start.getId());
        expect(group.getCount()).toBe(5);
        expect(group.getEntrys()[0]).toBe(start);
        expect(group.getEntryById(other.start.getId())).toBeNull();
        expect(group.getEntrysByType(Entry.TYPE_ACTION)).toEqual([yes, no]);
        expect(group.getEntrysByClass('Equal')).toEqual([equal]);
        expect(manager.getEntryList().getEntrysByClass('Start')).toEqual([start, other.start]);
        expect(group.checkStructur()).toBe(true);

        const path = new EntryPath(group);

        expect(path.findEntry(end.getId(), 'Equal')).toBe(equal);
        expect(path.findEntry(end.getId(), Entry.TYPE_START, EntryPath.SEARCH_TYPE)).toBe(start);
        expect(path.findEntry(start.getId(), 'End', EntryPath.SEARCH_CLASS, false)).toBe(end);
        expect(path.findEntry(start.getId(), 'Nope', EntryPath.SEARCH_CLASS, false)).toBeNull();
        expect(path.getPrevEntrys(end)).toEqual([yes, no]);
        expect(path.getNextEntrys(equal)).toEqual([yes, no]);

        // first search finds one action before end, the next search the other one
        const first = path.findEntry(end.getId(), Entry.TYPE_ACTION, EntryPath.SEARCH_TYPE);
        const second = path.findNextEntry(end.getId(), Entry.TYPE_ACTION, EntryPath.SEARCH_TYPE);

        expect(new Set([first, second])).toEqual(new Set([yes, no]));

        path.setMaxDeep(0);
        expect(path.findEntry(end.getId(), 'Start')).toBeNull();

        // a dangling link breaks the structure
        no.getLinkList().getLinks()[0].setEntryId('missing');
        expect(group.checkStructur()).toBe(false);
    });

    it('accepts cycles in checkStructur', () => {
        const start = new Start();
        const equal = new Equal(null, 'f', 'v');
        const loop = new TrailAction();
        const end = new End();

        start.addLink('', equal);
        equal.addLink(Equal.LINK_TRUE, end);
        equal.addLink(Equal.LINK_FALSE, loop);
        loop.addLink('', equal);

        expect(addGroup(start, equal, loop, end).checkStructur()).toBe(true);
    });

    it('runs a sub-process from an action and keeps the parent active', () => {
        const sub = linearFlow(['s1', 's2']);
        let subprocess: Subprocess | null = null;
        let activeAfterSub: Process | null = null;

        class RunSub extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                const parent = manager.getActivProcess();

                expect(parent).not.toBeNull();

                subprocess = manager.createSubProcess(sub.start, parent!);
                subprocess.execute({fromParent: true});
                activeAfterSub = manager.getActivProcess();

                const entry = this.getLinkObject();

                this._setEnd();

                return this._executeNext(entry, {...params, sub: sub.end.getResult()});
            }

        }

        const start = new Start();
        const run = new RunSub();
        const end = new End();

        start.addLink('', run);
        run.addLink('', end);
        addGroup(start, run, end);

        const process = manager.createProcess(start);

        process.execute();

        expect(process.isEnd()).toBe(true);
        expect(subprocess).toBeInstanceOf(Subprocess);
        expect(subprocess!.isEnd()).toBe(true);
        expect(subprocess!.getParentProcessId()).toBe(process.getId());
        expect(activeAfterSub).toBe(process);
        expect(end.getResult().sub).toEqual({fromParent: true, trail: ['s1', 's2']});
        // the sub-process counted its own entries only
        expect(process.getGlobalData().getEntryExecuteCount()).toBe(3);
        expect(subprocess!.getGlobalData().getEntryExecuteCount()).toBe(4);
    });

    it('shares global data between entries and seeds it from params.global', () => {
        const seen: unknown[] = [];

        class SetGlobal extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                seen.push(manager.getGlobalData('seed'));
                manager.setGlobalData('counter', 41);

                const entry = this.getLinkObject();

                this._setEnd();

                return this._executeNext(entry, params);
            }

        }

        class ReadGlobal extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                seen.push(Number(manager.getGlobalData('counter')) + 1);

                const entry = this.getLinkObject();

                // save params (and the global data) in the process param list
                this._setEnd(params);

                return this._executeNext(entry, params);
            }

        }

        const start = new Start();
        const set = new SetGlobal();
        const read = new ReadGlobal();
        const end = new End();

        start.addLink('', set);
        set.addLink('', read);
        read.addLink('', end);
        addGroup(start, set, read, end);

        const process = manager.createProcess(start);

        process.execute({global: {seed: 'abc'}, a: 1});

        expect(seen).toEqual(['abc', 42]);
        expect(process.getGlobalData().getData()).toMatchObject({seed: 'abc', counter: 41});
        // outside of a run there is no active process
        expect(manager.getGlobalDatas()).toBeNull();

        const saved = process.getParamList().getParamsArray();

        expect(saved.a).toBe(1);
        expect(saved[ProcessGlobalData.PARAM_GLOBAL]).toMatchObject({seed: 'abc', counter: 41, entry_execute_count: 3});
        expect(new ProcessGlobalData(process.getParamList()).get('seed')).toBe('abc');
    });

    it('waits at an entry and resumes there on the next execute (process params)', () => {
        let calls = 0;

        class WaitApproval extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                calls++;

                if (params.approved !== true) {
                    this._status = Entry.STATUS_WAIT;
                    return undefined;
                }

                const entry = this.getLinkObject();

                this._setEnd();

                return this._executeNext(entry, params);
            }

        }

        const start = new Start();
        const wait = new WaitApproval();
        const end = new End();

        start.addLink('', wait);
        wait.addLink('', end);
        addGroup(start, wait, end);

        const process = manager.createProcess(start);

        manager.getProcessList().addProcess(process);

        process.execute();
        expect(process.isEnd()).toBe(false);
        expect(process.isWorked()).toBe(true);
        expect(process.getCurrentWorkflowEntry()).toBe(wait);
        expect(wait.getStatus()).toBe(Entry.STATUS_WAIT);
        expect(wait.getTimeWork()).toBeGreaterThanOrEqual(0);

        // cronjob runs active processes: still waiting
        expect(new WorkflowCronjob().exec()).toBe(false);
        expect(process.isEnd()).toBe(false);

        process.getParamList().addParamValue('approved', true);
        new WorkflowCronjob().exec();

        expect(process.isEnd()).toBe(true);
        expect(calls).toBe(3);
        expect(end.getResult().approved).toBe(true);
        expect(manager.getProcessList().getActivProcesses()).toEqual([]);
        expect(manager.getProcessList().getProcessById(process.getId())).toBe(process);
    });

    it('stops an endless loop at the max-execution guard (per run)', () => {
        const start = new Start();
        const action = new TrailAction();
        const connector = new Connector();

        start.addLink('', action);
        action.addLink('', connector);
        connector.setStart(start);
        addGroup(start, action, connector);

        const process = manager.createProcess(start);

        process.execute({global: {[ProcessGlobalData.VAR_ENTRY_EXECUTE_MAX]: 10}});

        expect(process.isEnd()).toBe(false);
        expect(process.getGlobalData().getEntryExecuteCount()).toBe(10);
        // the entry that hit the guard is the resume point
        expect(process.getCurrentWorkflowEntry()).toBe(action);

        // default limit
        const other = manager.createProcess(start);

        other.execute();
        expect(other.getGlobalData().getEntryExecuteCount()).toBe(ProcessGlobalData.VALUE_ENTRY_EXECUTE_MAX);
        expect(other.isEnd()).toBe(false);
    });

    it('continues with another entry via EntryExceptionNext', () => {
        const flowB = linearFlow(['b']);

        class Jump extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                this._setEnd();

                return EntryExceptionNext.create(flowB.start, {...params, jumped: true}).trigger();
            }

        }

        const start = new Start();
        const jump = new Jump();

        start.addLink('', jump);
        addGroup(start, jump);

        const process = manager.createProcess(start);

        process.execute();
        expect(process.getWorkflowEnd()).toBe(flowB.end);
        expect(flowB.end.getResult()).toEqual({jumped: true, trail: ['b']});
    });

    it('propagates entry errors and refuses async entries in the sync execute', async() => {
        class Fail extends Action {

            public execute(params: EntryParams): EntryExecuteResult {
                if (!this._setStart(params)) {
                    return undefined;
                }

                throw new Error('boom');
            }

        }

        const start = new Start();
        const fail = new Fail();

        start.addLink('', fail);
        addGroup(start, fail);

        const process = manager.createProcess(start);

        expect(() => process.execute()).toThrow('boom');
        expect(process.isEnd()).toBe(false);
        await expect(process.executeAsync()).rejects.toThrow('boom');

        const asyncStart = new Start();
        const asyncAction = new AsyncTrailAction();
        const end = new End();

        asyncStart.addLink('', asyncAction);
        asyncAction.addLink('', end);
        addGroup(asyncStart, asyncAction, end);

        expect(() => manager.createProcess(asyncStart).execute()).toThrow(EntryException);

        // the refused async entry keeps running in the background: let it finish
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 20);
        });

        // a process without start does nothing
        expect(new Process().execute()).toBe(true);
        // entries outside of a process still work (no global data)
        expect(new End().execute({a: 1})).toBeUndefined();
    });

    it('awaits async entries with executeAsync, processes isolated', async() => {
        const start = new Start();
        const a = described(new AsyncTrailAction(), 'a');
        const b = described(new TrailAction(), 'b');
        const c = described(new AsyncTrailAction(), 'c');
        const end = new End();

        start.addLink('', a);
        a.addLink('', b);
        b.addLink('', c);
        c.addLink('', end);
        addGroup(start, a, b, c, end);

        const p1 = manager.createProcess(start);
        const p2 = manager.createProcess(start);

        const [r1, r2] = await Promise.all([p1.executeAsync({n: 1}), p2.executeAsync({n: 2})]);

        expect(r1 && r2).toBe(true);
        expect(p1.isEnd() && p2.isEnd()).toBe(true);
        expect(p1.getGlobalData().getEntryExecuteCount()).toBe(5);
        expect(p2.getGlobalData().getEntryExecuteCount()).toBe(5);
        expect(end.getResult().trail).toEqual(['a', 'b', 'c']);

        // sync flows run the same through executeAsync
        const linear = linearFlow(['x']);
        const p3 = manager.createProcess(linear.start);

        manager.getProcessList().addProcess(p3);
        await new WorkflowCronjob().execAsync();
        expect(p3.isEnd()).toBe(true);
        expect(linear.end.getResult().trail).toEqual(['x']);
    });

    it('exposes the manager singleton', () => {
        expect(WorkflowManager.getInstance()).toBe(WorkflowManager.getInstance());
        expect(manager.getGlobalData('x')).toBeNull();
        expect(new End()).toBeInstanceOf(Action);
    });
});