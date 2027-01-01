import { Ports } from './Ports.js';
export class Step {
    static next(port = Ports.ACTION, params, message) {
        if (message === undefined || message === '') {
            return { kind: 'emit', outputs: [{ port: port, params: params }] };
        }
        return { kind: 'emit', outputs: [{ port: port, params: params }], message: message };
    }
    static split(...outputs) {
        return { kind: 'emit', outputs: outputs, split: true };
    }
    static wait(wait = {}) {
        return { kind: 'wait', wait: wait };
    }
    static end(params, terminate = false, outcome) {
        if (outcome === undefined || outcome === '') {
            return { kind: 'end', params: params, terminate: terminate };
        }
        return { kind: 'end', params: params, terminate: terminate, outcome: outcome };
    }
    static jump(entry, params) {
        return { kind: 'jump', entry: entry, params: params };
    }
}
//# sourceMappingURL=StepResult.js.map