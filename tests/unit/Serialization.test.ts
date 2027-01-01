// New: JSON round trips of the format 1 layer (entries, params, links, groups, foreign exports)
import {beforeEach, describe, expect, it} from 'vitest';
import {
    Connector,
    End,
    EntryException,
    EntryGroup,
    type EntryGroupData,
    EntryLink,
    EntryParam,
    EntryParamList,
    Equal,
    Start,
    WorkflowImportIds,
    WorkflowManager
} from '../../src/index.js';
import {addGroup, buildSample, described, normalize, resetManager, TrailAction} from './helpers.js';

const ids = (group: EntryGroup): string[] => group.getEntrys().map((e: {getId(): string;}): string => e.getId());

describe('Serialization', () => {
    let manager: WorkflowManager;

    beforeEach(() => {
        manager = resetManager();
    });

    it('round-trips JSON: import -> export -> import gives the same graph with new ids', () => {
        const group = buildSample();
        const json1 = group.toJson();

        expect(json1.count).toBe(6);
        expect(json1.entrys[0].class).toBe('Start');

        const g2 = new EntryGroup();

        g2.fromJson(JSON.parse(JSON.stringify(json1)) as EntryGroupData);

        const json2 = g2.toJson();

        expect(normalize(json2)).toEqual(normalize(json1));
        expect(ids(g2).some((id: string): boolean => ids(group).includes(id))).toBe(false);
        expect(g2.getId()).toBe(g2.getEntrys()[0].getId());

        // a second import of the same data gives a separate copy (fresh id table)
        const g3 = new EntryGroup();

        g3.fromJson(JSON.parse(JSON.stringify(json2)) as EntryGroupData);
        expect(normalize(g3.toJson())).toEqual(normalize(json1));
        expect(ids(g3).some((id: string): boolean => ids(g2).includes(id))).toBe(false);
        expect(manager.getEntryList().count()).toBe(18);

        // the imported copy runs like the original
        const end = g3.getEntrysByClass('End')[0] as End;

        manager.createProcess(g3.getEntrys()[0]).execute({status: 'paid', amount: 500});
        expect(end.getResult().trail).toEqual(['big']);
        manager.createProcess(g3.getEntrys()[0]).execute({status: 'open', amount: 5});
        expect(end.getResult()).toEqual({status: 'open', total: 5});
    });

    it('imports exports of other sources (foreign ids, padded descriptions)', () => {
        const data: EntryGroupData = {
            id: 's1',
            count: 3,
            entrys: [
                {
                    id: 's1', class: 'Start', groupid: 's1', description: 'start',
                    params: [], links: [{id: 'l1', name: 'action', entryid: 'e2'}]
                },
                {
                    id: 'e2', class: 'Equal', groupid: 's1', description: ' check ',
                    params: [{id: 'p1', name: 'checkField', value: 'a'}, {id: 'p2', name: 'checkValue', value: 'b'}],
                    links: [{id: 'l2', name: 'true', entryid: 'e3'}, {id: 'l3', name: 'false', entryid: 'e3'}]
                },
                {id: 'e3', class: 'End', groupid: 's1', description: 'end', params: [], links: []}
            ]
        };

        const group = new EntryGroup();

        group.fromJson(data);

        const [start, equal, end] = group.getEntrys();

        expect(start).toBeInstanceOf(Start);
        expect(equal).toBeInstanceOf(Equal);
        expect(end).toBeInstanceOf(End);
        expect(equal.getDescription()).toBe('check');
        expect((equal as Equal).getCheckField()).toBe('a');
        expect(equal.getSourceClass()).toBe('Equal');
        expect(equal.getClassName()).toBe('Equal');
        expect(equal.getOriginalSourceObject()).toBe(equal);
        expect(start.getId()).not.toBe('s1');
        expect(group.getId()).toBe(start.getId());
        expect(equal.getParamList().getParam('checkField')?.getId()).not.toBe('p1');
        expect(group.checkStructur()).toBe(true);

        const process = manager.createProcess(start);

        process.execute({a: 'B'});
        expect(process.getWorkflowEnd()).toBe(end);
    });

    it('rejects unknown entry classes without touching the entry list', () => {
        const data: EntryGroupData = {
            id: 'x',
            count: 2,
            entrys: [
                {id: 'x', class: 'Start', groupid: 'x', description: '', params: [], links: []},
                {id: 'y', class: 'NoSuchEntry', groupid: 'x', description: '', params: [], links: []}
            ]
        };

        expect(() => new EntryGroup().fromJson(data)).toThrow(EntryException);
        expect(() => new EntryGroup().fromJson(data)).toThrow('Entry can`t create by class: NoSuchEntry');
        expect(manager.getEntryList().count()).toBe(0);
    });

    it('serializes single params, param lists and links', () => {
        const param = new EntryParam('p');

        param.setName('n');
        param.setValue(42);

        const json = param.toJson();

        expect(json).toEqual({id: 'p', name: 'n', value: 42});

        WorkflowImportIds.resetIdChanges();

        const back = new EntryParam();

        back.fromJson(json);
        expect(back.getValue()).toBe(42);
        expect(back.getName()).toBe('n');
        expect(back.getId()).not.toBeNull();

        const fromJson = new EntryParam();

        fromJson.fromJson({id: null, name: 'j', value: '  padded  '});
        expect(fromJson.getValue()).toBe('padded');
        expect(fromJson.getId()).toBeNull();

        const list = new EntryParamList();

        list.addParamsArray({'a': 1, 'b': 'x', '': 'ignored'});
        list.setParamValue('a', 2);
        expect(list.getParamsArray()).toEqual({a: 2, b: 'x'});

        const list2 = new EntryParamList();

        list2.fromJson(list.toJson());
        expect(list2.getParamsArray()).toEqual({a: 2, b: 'x'});
        list2.removeParam(list2.getParam('a')!);
        expect(list2.getParamsArray()).toEqual({b: 'x'});

        const link = new EntryLink('l');

        link.setName('n"x');
        link.setEntryId('e');
        expect(link.toJson()).toEqual({id: 'l', name: 'n"x', entryid: 'e'});

        const link2 = new EntryLink();

        link2.fromJson(link.toJson());
        expect(link2.toJson()).toEqual({id: link2.getId(), name: 'n"x', entryid: 'e'});
        expect(link2.getEntry()).toBeNull();
    });

    it('keeps links back to the own start and to other workflows on import', () => {
        // other workflow: start -> end
        const otherStart = new Start();
        const otherEnd = new End();

        otherStart.addLink('', otherEnd);
        addGroup(otherStart, otherEnd);

        // start -> loop (TrailAction) -> connector(own start), plus jump: connector to the other workflow
        const start = new Start();
        const loop = described(new TrailAction(), 'loop');
        const back = new Connector();
        const jump = new Connector();

        start.addLink('', loop);
        loop.addLink('', back);
        back.setStart(start);
        jump.setStart(otherStart);

        const group = addGroup(start, loop, back, jump);
        const json = group.toJson();

        for (let i = 0; i < 2; i++) {
            const g2 = new EntryGroup();

            g2.fromJson(JSON.parse(JSON.stringify(json)) as EntryGroupData);
            const nstart = g2.getEntrysByType('start')[0];
            const [nback, njump] = g2.getEntrysByType('connector') as Connector[];

            expect(g2.getId()).toBe(nstart.getId());
            expect(nstart.getId()).not.toBe(start.getId());
            expect(nback.getStartId()).toBe(nstart.getId());
            expect(nback.getLinkObject(Connector.LINK_CONNECTOR)).toBe(nstart);
            expect(njump.getStartId()).toBe(otherStart.getId());
            expect(normalize(g2.toJson())).toEqual(normalize(json));
            expect(g2.checkStructur()).toBe(true);
        }
    });
});