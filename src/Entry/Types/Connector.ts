// Ported from PHP: Workflow/Entry/Types/Connector.php
import {Entry} from '../Entry.js';
import {EntryTypeRegistry} from '../EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams} from '../IEntry.js';
import type {Start} from './Start.js';

/**
 * Connector - jumps to a start entry (of this or another workflow).
 * The target is stored as link "connector", so it survives JSON round-trips and id remapping.
 */
export class Connector extends Entry {

    public static readonly LINK_CONNECTOR = 'connector';

    protected override _type: string = Entry.TYPE_CONNECTOR;

    /**
     * Set the start entry to jump to.
     * @param {Start|string} start start entry or its id
     */
    public setStart(start: Start | string): void {
        const link = this._links.getLinkByName(Connector.LINK_CONNECTOR);
        const id = typeof start === 'string' ? start : start.getId();

        if (link === null) {
            this._links.addLinkTo(Connector.LINK_CONNECTOR, id);
        } else {
            link.setEntryId(id);
        }
    }

    /**
     * Id of the start entry or null.
     * @returns {string|null}
     */
    public getStartId(): string | null {
        return this._links.getLinkByName(Connector.LINK_CONNECTOR)?.getEntryId() ?? null;
    }

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        this._setEnd();

        return this._executeNext(this.getLinkObject(Connector.LINK_CONNECTOR), params);
    }

    public override acceptLinks(): string[] {
        return [Connector.LINK_CONNECTOR];
    }

}

EntryTypeRegistry.register('Connector', Connector);