import { Ports } from './Ports.js';
export const Step = {
    next: (port = Ports.ACTION, params, message) => message === undefined || message === '' ?
        { kind: 'emit', outputs: [{ port: port, params: params }] } :
        { kind: 'emit', outputs: [{ port: port, params: params }], message: message },
    split: (...outputs) => ({ kind: 'emit', outputs: outputs, split: true }),
    wait: (wait = {}) => ({ kind: 'wait', wait: wait }),
    end: (params, terminate = false) => ({ kind: 'end', params: params, terminate: terminate }),
    jump: (entry, params) => ({ kind: 'jump', entry: entry, params: params })
};
//# sourceMappingURL=StepResult.js.map