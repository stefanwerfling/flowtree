// New: groups of entry types (palette and node picker), see docs/entries-roadmap.md

/**
 * A group of entry types.
 */
export type EntryCategory = {
    key: string;

    /**
     * English label (the node UI translates it).
     */
    label: string;
};

/**
 * EntryCategories - the groups of `EntryHandler.category` in display order. Start entries are shown under "trigger"
 * whatever their category; unknown keys come last, in alphabetical order.
 */
export class EntryCategories {

    public static readonly TRIGGER = 'trigger';
    public static readonly FLOW = 'flow';
    public static readonly DATA = 'data';
    public static readonly LIST = 'list';
    public static readonly TEXT = 'text';
    public static readonly DATE = 'date';
    public static readonly MATH = 'math';
    public static readonly HUMAN = 'human';
    public static readonly MESSAGE = 'message';
    public static readonly INTEGRATION = 'integration';
    public static readonly CODE = 'code';

    /**
     * Groups in display order.
     */
    public static readonly ALL: readonly EntryCategory[] = [
        {key: EntryCategories.TRIGGER, label: 'Triggers'},
        {key: EntryCategories.FLOW, label: 'Flow'},
        {key: EntryCategories.DATA, label: 'Fields'},
        {key: EntryCategories.LIST, label: 'Lists'},
        {key: EntryCategories.TEXT, label: 'Text'},
        {key: EntryCategories.DATE, label: 'Date & time'},
        {key: EntryCategories.MATH, label: 'Math'},
        {key: EntryCategories.HUMAN, label: 'People'},
        {key: EntryCategories.MESSAGE, label: 'Messages'},
        {key: EntryCategories.INTEGRATION, label: 'Integration'},
        {key: EntryCategories.CODE, label: 'Code'}
    ];

    /**
     * Sort keys of groups: known ones in display order, then the others alphabetically.
     * @param {string} a
     * @param {string} b
     * @returns {number}
     */
    public static compare(a: string, b: string): number {
        const order = (key: string): number => {
            const at = EntryCategories.ALL.findIndex((c: EntryCategory): boolean => c.key === key);

            return at === -1 ? EntryCategories.ALL.length : at;
        };

        return order(a) - order(b) || a.localeCompare(b);
    }

}