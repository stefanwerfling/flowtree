import type { StepResult } from '../Runtime/StepResult.js';
import { type RemoteStepResult, type StepResultData } from '../Schemas/index.js';
export declare class StepResultCodec {
    static toData(result: StepResult): StepResultData;
    static fromRemote(answer: RemoteStepResult): StepResult;
    static fromData(data: StepResultData): StepResult;
}
