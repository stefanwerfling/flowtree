// New: tests of EntryList (id index, add / remove, lookup)
import {describe, expect, it} from 'vitest';
import {Action, EntryList, Start} from '../../src/index.js';
import {TrailAction} from './helpers.js';

/**
 * EntryList with access to its storage (entries added without addEntry()).
 */
class RawEntryList extends EntryList {

    public addRaw(entry: Start): void {
        this._storage.addElement(entry);
    }

}

describe('EntryList id index', () => {
    it('finds entries by id, also after remove and for duplicate ids', () => {
        const list = new EntryList();
        const a = new Start('a');
        const b = new Start('b');

        list.addEntry(a);
        list.addEntry(b);
        expect(list.getEntry('a')).toBe(a);
        expect(list.getEntry('b')).toBe(b);
        expect(list.getEntry('x')).toBeNull();

        // a cast copy with the same id: the first one wins (like the linear search), the copy after removing it
        const copy = a.cast('TrailAction');

        expect(copy).toBeInstanceOf(TrailAction);
        expect(copy).toBeInstanceOf(Action);
        list.addEntry(copy!);
        expect(list.getEntry('a')).toBe(a);
        expect(list.removeEntry(a)).toBe(true);
        expect(list.getEntry('a')).toBe(copy);
        expect(list.removeEntry(copy!)).toBe(true);
        expect(list.getEntry('a')).toBeNull();
        expect(list.removeEntry(a)).toBe(false);
        expect(list.count()).toBe(1);
    });

    it('finds entries added to the storage directly', () => {
        const list = new RawEntryList();
        const a = new Start('a');

        list.addRaw(a);
        expect(list.getEntry('a')).toBe(a);
        expect(list.getEntry('a')).toBe(a);
    });
});