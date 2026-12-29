// Ported from PHP: Workflow/Entry/EntryException.php
import {Exception} from '../Core/index.js';

/**
 * EntryException
 */
export class EntryException extends Exception {

    public static readonly UNKNOWN_CLASS = 'Entry can`t create by class: %s';
    public static readonly ASYNC_ENTRY = 'Entry %s returned a Promise, use Process.executeAsync().';

}