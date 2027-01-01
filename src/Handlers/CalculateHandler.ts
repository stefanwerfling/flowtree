// New: math entry Calculate (E2 of docs/entries-roadmap.md; the math calculate entry of format 1)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type CalculateConfig, type ConfigFieldHint, ConfigWidget, type ParamSpec, ParamType, SchemaCalculateConfig} from '../Schemas/index.js';
import {Formula, type FormulaNode} from './Formula.js';

/**
 * Calculate - a formula with params (`(price * count) * 1.19`, functions min max round floor ceil abs sqrt), no
 * code. Port error with `error.message` when a param is missing or no number, or the result is not finite.
 */
export class CalculateHandler implements EntryHandler<CalculateConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Calculate';

    /**
     * Default target.
     */
    public static readonly TARGET = 'result';

    /**
     * Parsed formulas.
     * @protected
     */
    protected _parsed: Map<string, FormulaNode> = new Map();

    public readonly type = CalculateHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'math';
    public readonly configSchema = SchemaCalculateConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'formula', label: 'Formula'},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path},
        {path: 'decimals', label: 'Decimals'}
    ];
    public readonly docs = [
        'Calculates a formula with params, e.g. `round(order.total * 1.19, 2)`.',
        '',
        'Operators `+ - * / % ^` and brackets; functions `min`, `max`, `round(x, decimals)`, `floor`, `ceil`, `abs`, `sqrt`. Params by path; numeric texts count as numbers.',
        '',
        '**Ports:** `action` (result, default `result`), `error` (missing or non-numeric param, division by zero; `error.message`).'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}, {name: Ports.ERROR}];
    }

    public params(config: CalculateConfig, input: readonly ParamSpec[], port: string): ParamSpec[] {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, {path: 'error.message', type: ParamType.string, description: 'Why the formula failed'});
        }

        return ParamSpecs.set(input, {path: config.target ?? CalculateHandler.TARGET, type: ParamType.number, description: config.formula});
    }

    public compile(config: CalculateConfig): CalculateConfig {
        const issues: string[] = [];

        try {
            this._node(config.formula);
        } catch (e) {
            issues.push(`formula: ${e instanceof Error ? e.message : String(e)}`);
        }

        if (config.decimals !== undefined && (!Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 15)) {
            issues.push('decimals: an integer 0-15');
        }

        try {
            ParamPath.parse(config.target ?? CalculateHandler.TARGET);
        } catch (e) {
            issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: CalculateConfig): StepResult {
        try {
            let value = Formula.evaluate(this._node(config.formula), params);

            if (config.decimals !== undefined) {
                value = Formula.round(value, config.decimals);
            }

            return Step.next(Ports.ACTION, ParamPath.set(params, config.target ?? CalculateHandler.TARGET, value));
        } catch (e) {
            return Step.next(Ports.ERROR, {...params, error: {name: 'CalculateError', message: e instanceof Error ? e.message : String(e)}});
        }
    }

    /**
     * Parsed formula (cached, bounded).
     * @param {string} formula
     * @returns {FormulaNode}
     * @protected
     */
    protected _node(formula: string): FormulaNode {
        let node = this._parsed.get(formula);

        if (node === undefined) {
            node = Formula.parse(formula);

            if (this._parsed.size >= 500) {
                this._parsed.clear();
            }

            this._parsed.set(formula, node);
        }

        return node;
    }

}