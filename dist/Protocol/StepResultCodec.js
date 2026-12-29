import { StepKind } from '../Schemas/index.js';
export class StepResultCodec {
    static toData(result) {
        switch (result.kind) {
            case 'emit': {
                const data = {
                    kind: StepKind.emit,
                    outputs: result.outputs.map((o) => o.params === undefined ? { port: o.port } : { port: o.port, params: { ...o.params } })
                };
                if (result.split === true) {
                    data.split = true;
                }
                return data;
            }
            case 'wait':
                return { kind: StepKind.wait, wait: JSON.parse(JSON.stringify(result.wait)) };
            case 'end': {
                const data = { kind: StepKind.end, terminate: result.terminate === true };
                if (result.params !== undefined) {
                    data.params = { ...result.params };
                }
                return data;
            }
            case 'jump': {
                const data = { kind: StepKind.jump, entry: result.entry };
                if (result.params !== undefined) {
                    data.params = { ...result.params };
                }
                return data;
            }
        }
        throw new Error('StepResultCodec: unknown step result');
    }
    static fromData(data) {
        switch (data.kind) {
            case StepKind.emit:
                if (data.outputs === undefined) {
                    throw new Error('step result emit without outputs');
                }
                return { kind: 'emit', outputs: data.outputs, split: data.split === true };
            case StepKind.wait: {
                const wait = { ...data.wait ?? {} };
                return { kind: 'wait', wait: wait };
            }
            case StepKind.end:
                return data.params === undefined ? { kind: 'end', terminate: data.terminate === true } : { kind: 'end', params: data.params, terminate: data.terminate === true };
            case StepKind.jump:
                if (data.entry === undefined) {
                    throw new Error('step result jump without entry');
                }
                return data.params === undefined ? { kind: 'jump', entry: data.entry } : { kind: 'jump', entry: data.entry, params: data.params };
        }
        throw new Error('StepResultCodec: unknown step kind');
    }
}
//# sourceMappingURL=StepResultCodec.js.map