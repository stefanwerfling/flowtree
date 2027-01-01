// New: tests of the WorkflowManager singleton reset
import {describe, expect, it} from 'vitest';
import {WorkflowManager} from '../../src/WorkflowManager.js';

describe('WorkflowManager.setInstance', () => {
    it('replaces and resets the singleton', () => {
        const first = WorkflowManager.getInstance();
        expect(WorkflowManager.getInstance()).toBe(first);

        const replacement = new WorkflowManager();
        WorkflowManager.setInstance(replacement);
        expect(WorkflowManager.getInstance()).toBe(replacement);

        WorkflowManager.setInstance(null);
        const fresh = WorkflowManager.getInstance();
        expect(fresh).not.toBe(replacement);
        expect(WorkflowManager.getInstance()).toBe(fresh);
    });
});