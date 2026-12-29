// Ported from PHP: Workflow/Entry/EntryExceptionExecuteMax.php
import {EntryException} from './EntryException.js';

/**
 * EntryExceptionExecuteMax - max execute entry step limit reached.
 */
export class EntryExceptionExecuteMax extends EntryException {

    public static readonly MAX = 'Max execute entry step limit catch.';

}