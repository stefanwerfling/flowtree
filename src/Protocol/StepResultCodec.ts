// New: StepResult <-> StepResultData (protocol)
import type {Emit, StepResult, WaitOptions} from '../Runtime/StepResult.js';
import {type EmitOutput, type RemoteStepResult, SchemaRemoteStepResult, StepKind, type StepResultData, type WaitSpec} from '../Schemas/index.js';
import {Protocol} from './Protocol.js';

/**
 * StepResultCodec - converts step results for remote execution.
 */
export class StepResultCodec {

    /**
     * To protocol data.
     * @param {StepResult} result
     * @returns {StepResultData}
     */
    public static toData(result: StepResult): StepResultData {
        switch (result.kind) {
            case 'emit': {
                const data: StepResultData = {
                    kind: StepKind.emit,
                    outputs: result.outputs.map((o: Emit): EmitOutput => o.params === undefined ? {port: o.port} : {port: o.port, params: {...o.params}})
                };

                if (result.split === true) {
                    data.split = true;
                }

                if (result.message !== undefined) {
                    data.message = result.message;
                }

                return data;
            }

            case 'wait':
                return {kind: StepKind.wait, wait: JSON.parse(JSON.stringify(result.wait)) as WaitSpec};

            case 'end': {
                const data: StepResultData = {kind: StepKind.end, terminate: result.terminate === true};

                if (result.params !== undefined) {
                    data.params = {...result.params};
                }

                if (result.outcome !== undefined) {
                    data.outcome = result.outcome;
                }

                return data;
            }

            case 'jump': {
                const data: StepResultData = {kind: StepKind.jump, entry: result.entry};

                if (result.params !== undefined) {
                    data.params = {...result.params};
                }

                return data;
            }
        }

        throw new Error('StepResultCodec: unknown step result');
    }

    /**
     * From a remote answer (validated): the result, or throws its error.
     * @param {RemoteStepResult} answer
     * @returns {StepResult}
     */
    public static fromRemote(answer: RemoteStepResult): StepResult {
        const valid = Protocol.assert(SchemaRemoteStepResult, answer, 'remote step result');

        if (valid.error !== undefined) {
            const error = new Error(valid.error.message);

            error.name = valid.error.name;

            if (valid.error.code !== undefined) {
                (error as Error & {code: string | number;}).code = valid.error.code;
            }

            throw error;
        }

        if (valid.result === undefined) {
            throw new Error(`remote step ${valid.request} returned neither result nor error`);
        }

        return StepResultCodec.fromData(valid.result);
    }

    /**
     * From protocol data (already schema-validated).
     * @param {StepResultData} data
     * @returns {StepResult}
     * @throws {Error} kind-specific field missing
     */
    public static fromData(data: StepResultData): StepResult {
        switch (data.kind) {
            case StepKind.emit:
                if (data.outputs === undefined) {
                    throw new Error('step result emit without outputs');
                }

                return data.message === undefined ?
                    {kind: 'emit', outputs: data.outputs, split: data.split === true} :
                    {kind: 'emit', outputs: data.outputs, split: data.split === true, message: data.message};

            case StepKind.wait: {
                const wait: WaitOptions = {...data.wait ?? {}};

                return {kind: 'wait', wait: wait};
            }

            case StepKind.end: {
                const end: Extract<StepResult, {kind: 'end';}> = {kind: 'end', terminate: data.terminate === true};

                if (data.params !== undefined) {
                    end.params = data.params;
                }

                if (data.outcome !== undefined) {
                    end.outcome = data.outcome;
                }

                return end;
            }

            case StepKind.jump:
                if (data.entry === undefined) {
                    throw new Error('step result jump without entry');
                }

                return data.params === undefined ? {kind: 'jump', entry: data.entry} : {kind: 'jump', entry: data.entry, params: data.params};
        }

        throw new Error('StepResultCodec: unknown step kind');
    }

}