// New: tests of the format 2 model: validator and the format 1 <-> 2 converter (round trips)
import {beforeEach, describe, expect, it} from 'vitest';
import {
    Connector,
    End,
    EntryGroup,
    type EntryGroupData,
    EntryOnError,
    ModelException,
    PlacementMode,
    Start,
    type WorkflowDefinition,
    WorkflowConverter,
    WorkflowDefinitionValidator,
    type WorkflowManager
} from '../../src/index.js';
import {addGroup, buildSample, normalize, resetManager, TrailAction} from './helpers.js';

const minimal = (): WorkflowDefinition => ({
    format: 2,
    id: 'wf',
    version: 1,
    name: 'minimal',
    entries: [
        {id: 's', type: 'Start', typeVersion: 1, config: {}},
        {id: 'e', type: 'End', typeVersion: 1, config: {}}
    ],
    edges: [{from: {entry: 's', port: 'action'}, to: {entry: 'e'}}]
});

describe('WorkflowDefinitionValidator', () => {
    it('accepts a valid definition with all optional parts', () => {
        const def: WorkflowDefinition = {
            ...minimal(),
            description: 'd',
            tenant: 't1',
            settings: {autoAdopt: false, limits: {maxSteps: 10, maxRunTime: 1000, maxTokens: 5, deadline: null}, errorWorkflow: 'err', retention: {days: 30, failedDays: 0}},
            meta: {anything: [1, 2]}
        };

        def.entries[1] = {
            id: 'e',
            type: 'End',
            typeVersion: 2,
            name: 'end',
            config: {a: {b: 1}},
            credentials: {smtp: {id: 'c1', type: 'smtp'}},
            settings: {
                timeout: 500,
                retry: {max: 3, delay: 100, backoff: 2},
                onError: EntryOnError.port,
                breakpoint: null,
                placement: {mode: PlacementMode.pinned, node: 'node-a'}
            },
            ui: {x: 1, y: 2, color: '#fff'},
            meta: {process_name: 'x'}
        };

        const result = WorkflowDefinitionValidator.validate(JSON.parse(JSON.stringify(def)));

        expect(result).toEqual({ok: true, value: def});
    });

    it('reports structural errors with paths', () => {
        const result = WorkflowDefinitionValidator.validate({
            ...minimal(),
            entries: [{id: 's', type: 'Start', typeVersion: 1, config: {}, settings: {onError: 'bad'}}, {id: 1}],
            extra: true
        });

        expect(result.ok).toBe(false);

        const paths = result.ok ? [] : result.errors.map((e: {path: string;}): string => e.path);

        expect(paths).toContain('entries[0].settings.onError');
        expect(paths).toContain('entries[1].id');
        expect(paths).toContain('entries[1].config');
        expect(paths).toContain('extra');
    });

    it('reports semantic errors', () => {
        const def = minimal();

        def.format = 3;
        def.version = 1.5;
        def.entries.push({id: 's', type: '', typeVersion: 0, config: {}, settings: {
            retry: {max: -1, delay: 0.5, backoff: 0.5},
            placement: {mode: PlacementMode.label}
        }});
        def.edges.push(
            {from: {entry: 'nope', port: 'x'}, to: {entry: 'missing'}},
            {from: {entry: 's', port: 'x'}, to: {entry: 'e'}, target: {entry: 'other'}},
            {from: {entry: 's', port: 'y'}}
        );

        const result = WorkflowDefinitionValidator.validate(def);

        expect(result.ok).toBe(false);
        expect(result.ok ? [] : result.errors).toEqual([
            {path: 'format', message: 'expected 2'},
            {path: 'version', message: 'expected an integer >= 1'},
            {path: 'entries[2].type', message: 'must not be empty'},
            {path: 'entries[2].typeVersion', message: 'expected an integer >= 1'},
            {path: 'entries[2].id', message: 'duplicate entry id "s"'},
            {path: 'entries[2].settings.retry.max', message: 'expected an integer >= 0'},
            {path: 'entries[2].settings.retry.delay', message: 'expected an integer >= 0'},
            {path: 'entries[2].settings.retry.backoff', message: 'expected a number >= 1'},
            {path: 'entries[2].settings.placement.labels', message: 'is required for mode label'},
            {path: 'edges[1].from.entry', message: 'unknown entry "nope"'},
            {path: 'edges[1].to.entry', message: 'unknown entry "missing"'},
            {path: 'edges[2]', message: 'needs exactly one of to and target'},
            {path: 'edges[3]', message: 'needs exactly one of to and target'}
        ]);

        expect(() => WorkflowDefinitionValidator.assert(def)).toThrow(ModelException);
        expect(() => WorkflowDefinitionValidator.assert(def)).toThrow('Invalid workflow definition: format: expected 2;');
    });
});

describe('WorkflowDefinitionValidator: retention', () => {
    it('accepts whole days from 0 and rejects the rest', () => {
        const ok = WorkflowDefinitionValidator.validate({...minimal(), settings: {retention: {days: 0, failedDays: 90}}});
        const bad = WorkflowDefinitionValidator.validate({...minimal(), settings: {retention: {days: -1, failedDays: 1.5}}});

        expect(ok.ok).toBe(true);
        expect(bad.ok ? [] : bad.errors.map((e: {path: string;}): string => e.path)).toEqual(['settings.retention.days', 'settings.retention.failedDays']);
    });
});

describe('WorkflowConverter', () => {
    let manager: WorkflowManager;

    beforeEach(() => {
        manager = resetManager();
    });

    it('converts format 1 -> 2 -> 1 without losing the graph', () => {
        const group = buildSample();
        const v1 = group.toJson();
        const def = WorkflowConverter.fromV1(JSON.parse(JSON.stringify(v1)));

        expect(def.id).toBe(group.getId());
        expect(def.name).toBe('Order <received> & "checked"');
        expect(def.entries.map((e: {type: string;}): string => e.type)).toEqual(['Start', 'Equal', 'GreaterThan', 'FieldTo', 'TrailAction', 'End']);

        const equal = def.entries[1];

        expect(equal.config).toEqual({checkField: 'status', checkValue: 'paid'});
        expect(equal.settings).toEqual({deadline: 2000000000});
        expect(def.edges.filter((e: {from: {entry: string;};}): boolean => e.from.entry === equal.id).map((e: {from: {port: string;};}): string => e.from.port))
        .toEqual(['true', 'false', 'timeout']);

        // back to format 1: same graph, imports and runs like the original
        const back = WorkflowConverter.toV1(def);

        expect(normalize(back as EntryGroupData)).toEqual(normalize(v1));

        const imported = new EntryGroup();

        imported.fromJson(back as EntryGroupData);

        const end = imported.getEntrysByClass('End')[0] as End;

        manager.createProcess(imported.getEntrys()[0]).execute({status: 'paid', amount: 500});
        expect(end.getResult().trail).toEqual(['big']);
    });

    it('converts format 2 -> 1 -> 2 to the same definition', () => {
        const def = WorkflowConverter.fromV1(buildSample().toJson());

        expect(WorkflowConverter.fromV1(WorkflowConverter.toV1(def))).toEqual(def);
    });

    it('maps links outside the group to targets (Connector to another workflow)', () => {
        const otherStart = new Start();
        const otherEnd = new End();

        otherStart.addLink('', otherEnd);
        addGroup(otherStart, otherEnd);

        const start = new Start();
        const loop = new TrailAction();
        const back = new Connector();
        const jump = new Connector();

        start.addLink('', loop);
        loop.addLink('', back);
        back.setStart(start);
        jump.setStart(otherStart);

        const def = WorkflowConverter.fromV1(addGroup(start, loop, back, jump).toJson());

        expect(def.edges).toContainEqual({from: {entry: back.getId(), port: Connector.LINK_CONNECTOR}, to: {entry: start.getId()}});
        expect(def.edges).toContainEqual({from: {entry: jump.getId(), port: Connector.LINK_CONNECTOR}, target: {entry: otherStart.getId()}});
        expect(WorkflowConverter.fromV1(WorkflowConverter.toV1(def))).toEqual(def);
    });

    it('maps format 1 editor data and process params to ui / meta and back', () => {
        const data = {
            id: 's1',
            count: 1,
            entrys: [{
                id: 's1',
                class: 'Start',
                groupid: 's1',
                description: 'start',
                position_x: '120',
                position_y: 40,
                start_type: 'single',
                use_as_entry: true,
                unknownLegacyKey: 'ignored',
                params: [
                    {id: 'p1', name: 'color_body', value: '#eeeeef'},
                    {id: 'p2', name: 'icon', value: 'cog'},
                    {id: 'p3', name: 'process_name', value: 'Order'},
                    {id: 'p4', name: 'process_percent', value: 10},
                    {id: 'p5', name: 'limit', value: 5}
                ],
                links: [{id: 'l1', name: 'action', entryid: ''}]
            }]
        };

        const def = WorkflowConverter.fromV1(data);
        const [entry] = def.entries;

        expect(entry).toEqual({
            id: 's1',
            type: 'Start',
            typeVersion: 1,
            name: 'start',
            config: {limit: 5},
            ui: {x: 120, y: 40, color: '#eeeeef', icon: 'cog'},
            meta: {process_name: 'Order', process_percent: 10, start_type: 'single', use_as_entry: true}
        });
        expect(def.edges).toEqual([]);

        const [v1] = WorkflowConverter.toV1(def).entrys;

        expect(v1).toMatchObject({position_x: 120, position_y: 40, start_type: 'single', use_as_entry: true});
        expect(v1.params.map((p: {name: string;}): string => p.name).sort())
        .toEqual(['color_body', 'icon', 'limit', 'process_name', 'process_percent']);
    });

    it('rejects invalid format 1 data with paths', () => {
        expect(() => WorkflowConverter.fromV1({id: 'x', count: 1, entrys: [{id: 'x', class: 'Start'}]})).toThrow(ModelException);

        try {
            WorkflowConverter.fromV1({id: 'x', count: 1, entrys: [{id: 'x', class: 'Start'}]});
        } catch (e) {
            expect((e as ModelException).errors.map((i: {path: string;}): string => i.path)).toEqual([
                'entrys[0].groupid',
                'entrys[0].description',
                'entrys[0].params',
                'entrys[0].links'
            ]);
        }
    });
});