export class EntryCategories {
    static TRIGGER = 'trigger';
    static FLOW = 'flow';
    static DATA = 'data';
    static LIST = 'list';
    static TEXT = 'text';
    static DATE = 'date';
    static MATH = 'math';
    static HUMAN = 'human';
    static MESSAGE = 'message';
    static INTEGRATION = 'integration';
    static CODE = 'code';
    static ALL = [
        { key: EntryCategories.TRIGGER, label: 'Triggers' },
        { key: EntryCategories.FLOW, label: 'Flow' },
        { key: EntryCategories.DATA, label: 'Fields' },
        { key: EntryCategories.LIST, label: 'Lists' },
        { key: EntryCategories.TEXT, label: 'Text' },
        { key: EntryCategories.DATE, label: 'Date & time' },
        { key: EntryCategories.MATH, label: 'Math' },
        { key: EntryCategories.HUMAN, label: 'People' },
        { key: EntryCategories.MESSAGE, label: 'Messages' },
        { key: EntryCategories.INTEGRATION, label: 'Integration' },
        { key: EntryCategories.CODE, label: 'Code' }
    ];
    static compare(a, b) {
        const order = (key) => {
            const at = EntryCategories.ALL.findIndex((c) => c.key === key);
            return at === -1 ? EntryCategories.ALL.length : at;
        };
        return order(a) - order(b) || a.localeCompare(b);
    }
}
//# sourceMappingURL=EntryCategories.js.map