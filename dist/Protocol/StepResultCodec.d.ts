import type { StepResult } from '../Runtime/StepResult.js';
import { type StepResultData } from '../Schemas/index.js';
export declare class StepResultCodec {
    static toData(result: StepResult): StepResultData;
    static fromData(data: StepResultData): StepResult;
}
