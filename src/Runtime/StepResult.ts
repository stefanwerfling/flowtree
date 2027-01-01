// New: result of one step of an entry handler
import type {TaskInfo} from '../Schemas/index.js';
import type {Params} from './Params.js';
import {Ports} from './Ports.js';

/**
 * One output of a step.
 */
export type Emit = {

    /**
     * Output port.
     */
    port: string;

    /**
     * New params, omitted = unchanged.
     */
    params?: Params;
};

/**
 * Wait options of a step.
 */
export type WaitOptions = {

    /**
     * New params while waiting (omitted = unchanged).
     */
    params?: Params;

    /**
     * Unix ms, the token is ready again after it.
     */
    until?: number;

    /**
     * Event name, see WorkflowRuntime.resume().
     */
    event?: string;

    /**
     * Output port taken when the wait ends, default action.
     */
    port?: string;

    /**
     * Output port taken when `until` passed while waiting for an event, default `port`.
     */
    timeoutPort?: string;

    /**
     * Run the entry again when the wait ends instead of continuing on a port (the resume data is in the params).
     */
    rerun?: boolean;

    /**
     * User task the token waits for (UserTask): stored on the token, indexed by the server for task lists.
     */
    task?: TaskInfo;
};

/**
 * Result of a step.
 * - emit: one output moves the token, several outputs (or `split`) create one token per target (parallel split);
 *   `message` is a note for the run trace (e.g. console output of a Code entry)
 * - wait: the token stops with reason wait (time and/or event)
 * - end: the token ends (terminate: the whole process)
 * - jump: the token moves to an entry of the workflow (EntryExceptionNext in format 1)
 */
export type StepResult =
    {kind: 'emit'; outputs: readonly Emit[]; split?: boolean; message?: string;} |
    {kind: 'wait'; wait: WaitOptions;} |
    {kind: 'end'; params?: Params; terminate?: boolean; outcome?: string;} |
    {kind: 'jump'; entry: string; params?: Params;};

/**
 * Builders for step results.
 */
export class Step {

    /**
     * Continue on one port.
     * @param {string} port
     * @param {Params} params
     * @param {string} [message] note for the run trace
     * @returns {StepResult}
     */
    public static next(port: string = Ports.ACTION, params?: Params, message?: string): StepResult {
        if (message === undefined || message === '') {
            return {kind: 'emit', outputs: [{port: port, params: params}]};
        }

        return {kind: 'emit', outputs: [{port: port, params: params}], message: message};
    }

    /**
     * Continue on several outputs at once. Always opens a split scope (a following Join collects the tokens),
     * also for one or zero outputs.
     * @param {Emit[]} outputs
     * @returns {StepResult}
     */
    public static split(...outputs: Emit[]): StepResult {
        return {kind: 'emit', outputs: outputs, split: true};
    }

    /**
     * Stop and wait.
     * @param {WaitOptions} wait
     * @returns {StepResult}
     */
    public static wait(wait: WaitOptions = {}): StepResult {
        return {kind: 'wait', wait: wait};
    }

    /**
     * End the token.
     * @param {Params} params
     * @param {boolean} terminate
     * @param {string} [outcome] name of the outcome (a port of a calling SubWorkflow)
     * @returns {StepResult}
     */
    public static end(params?: Params, terminate: boolean = false, outcome?: string): StepResult {
        if (outcome === undefined || outcome === '') {
            return {kind: 'end', params: params, terminate: terminate};
        }

        return {kind: 'end', params: params, terminate: terminate, outcome: outcome};
    }

    /**
     * Move to an entry.
     * @param {string} entry
     * @param {Params} params
     * @returns {StepResult}
     */
    public static jump(entry: string, params?: Params): StepResult {
        return {kind: 'jump', entry: entry, params: params};
    }

}