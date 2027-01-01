// New: tests of EntryTypeRegistry (custom types, aliases, cast)
/* eslint-disable max-classes-per-file -- test fixture classes */
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
    Action,
    Entry,
    type EntryExecuteResult,
    EntryException,
    EntryGroup,
    type EntryParams,
    EntryTypeRegistry,
    Start,
    End,
    WorkflowManager
} from '../../src/index.js';
import {addGroup, resetManager} from './helpers.js';

/**
 * Custom action: multiplies params.value by its param "factor".
 */
class Multiply extends Action {

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const factor = Number(this.getParamList().getParam('factor')?.getValue() ?? 1);
        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, {...params, value: Number(params.value) * factor});
    }

}

/**
 * Not registered.
 */
class Unregistered extends Action {

    public execute(_params: EntryParams): EntryExecuteResult {
        return undefined;
    }

}

describe('EntryTypeRegistry', () => {
    let manager: WorkflowManager;

    beforeEach(() => {
        manager = resetManager();
        EntryTypeRegistry.register('Multiply', Multiply, ['Legacy\\Multiply']);
    });

    afterEach(() => {
        EntryTypeRegistry.unregister('Multiply');
    });

    it('knows the built-in types', () => {
        expect(EntryTypeRegistry.getNames()).toEqual(expect.arrayContaining(['Start', 'End', 'Connector', 'Equal', 'FieldTo']));
        expect(EntryTypeRegistry.get('Start')).toBe(Start);
        expect(new Start().getClassName()).toBe('Start');
    });

    it('creates, exports and imports a custom entry type', () => {
        expect(EntryTypeRegistry.has('Multiply')).toBe(true);
        expect(EntryTypeRegistry.has('Legacy\\Multiply')).toBe(true);
        expect(EntryTypeRegistry.getName(Multiply)).toBe('Multiply');

        const created = manager.getEntryList().createEntry('Legacy\\Multiply');

        expect(created).toBeInstanceOf(Multiply);
        expect(manager.getEntryList().getEntrys()).toEqual([created]);
        expect(manager.getEntryList().createEntry('Nope')).toBeNull();

        const start = new Start();
        const multiply = new Multiply();
        const end = new End();

        multiply.getParamList().addParamValue('factor', 3);
        start.addLink('', multiply);
        multiply.addLink('', end);

        const group = addGroup(start, multiply, end);

        expect(multiply.getSourceClass()).toBe('Multiply');

        const imported = new EntryGroup();

        imported.fromJson(group.toJson());

        const [istart, imultiply, iend] = imported.getEntrys();

        expect(imultiply).toBeInstanceOf(Multiply);
        manager.createProcess(istart).execute({value: 7});
        expect((iend as End).getResult().value).toBe(21);

        EntryTypeRegistry.unregister('Multiply');
        expect(EntryTypeRegistry.has('Legacy\\Multiply')).toBe(false);
        expect(() => new EntryGroup().fromJson(group.toJson())).toThrow(EntryException);
    });

    it('casts between types and falls back to the class name for unregistered types', () => {
        const entry = new Unregistered('u1');

        entry.setDescription('d');
        entry.getParamList().addParamValue('factor', 2);
        entry.addLink('', 'target');

        expect(entry.getClassName()).toBe('Unregistered');
        expect(entry.cast('NoSuch')).toBeNull();

        const cast = entry.cast('Multiply') as Multiply;

        expect(cast).toBeInstanceOf(Multiply);
        expect(cast.getId()).toBe('u1');
        expect(cast.getDescription()).toBe('d');
        expect(cast.getSourceClass()).toBe('Unregistered');
        expect(cast.getLinks()).toEqual({action: 'target'});
        expect(cast.getParamList()).toBe(entry.getParamList());
        expect(cast.getType()).toBe(Entry.TYPE_ACTION);

        // an entry loaded as another class turns back into its source class
        const multiply = new Multiply('m1');
        const asStart = multiply.cast('Start')!;

        expect(asStart).toBeInstanceOf(Start);
        expect(asStart.getSourceClass()).toBe('Multiply');
        expect(asStart.getOriginalSourceObject()).toBeInstanceOf(Multiply);
    });
});