import { Vts } from 'vts';
import { SchemaRecordString } from '../Workflow/Common.js';
export const SchemaEqualConfig = Vts.object({
    checkField: Vts.string({ description: 'Param name' }),
    checkValue: Vts.string({ description: 'Value, compared case-insensitive as string' }),
}, {
    description: 'Config of Equal (format 1): ports true / false',
});
export const SchemaFieldToConfig = Vts.object({
    fieldTo: SchemaRecordString,
}, {
    description: 'Config of FieldTo (format 1): renames params',
});
//# sourceMappingURL=Legacy.js.map