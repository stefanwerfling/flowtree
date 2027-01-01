import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, ParamType, SchemaCalculateConfig } from '../Schemas/index.js';
import { Formula } from './Formula.js';
export class CalculateHandler {
    static TYPE = 'Calculate';
    static TARGET = 'result';
    _parsed = new Map();
    type = CalculateHandler.TYPE;
    version = 1;
    category = 'math';
    configSchema = SchemaCalculateConfig;
    configHints = [
        { path: 'formula', label: 'Formula' },
        { path: 'target', label: 'Result to', widget: ConfigWidget.path },
        { path: 'decimals', label: 'Decimals' }
    ];
    docs = [
        'Calculates a formula with params, e.g. `round(order.total * 1.19, 2)`.',
        '',
        'Operators `+ - * / % ^` and brackets; functions `min`, `max`, `round(x, decimals)`, `floor`, `ceil`, `abs`, `sqrt`. Params by path; numeric texts count as numbers.',
        '',
        '**Ports:** `action` (result, default `result`), `error` (missing or non-numeric param, division by zero; `error.message`).'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }, { name: Ports.ERROR }];
    }
    params(config, input, port) {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, { path: 'error.message', type: ParamType.string, description: 'Why the formula failed' });
        }
        return ParamSpecs.set(input, { path: config.target ?? CalculateHandler.TARGET, type: ParamType.number, description: config.formula });
    }
    compile(config) {
        const issues = [];
        try {
            this._node(config.formula);
        }
        catch (e) {
            issues.push(`formula: ${e instanceof Error ? e.message : String(e)}`);
        }
        if (config.decimals !== undefined && (!Number.isInteger(config.decimals) || config.decimals < 0 || config.decimals > 15)) {
            issues.push('decimals: an integer 0-15');
        }
        try {
            ParamPath.parse(config.target ?? CalculateHandler.TARGET);
        }
        catch (e) {
            issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(_ctx, params, config) {
        try {
            let value = Formula.evaluate(this._node(config.formula), params);
            if (config.decimals !== undefined) {
                value = Formula.round(value, config.decimals);
            }
            return Step.next(Ports.ACTION, ParamPath.set(params, config.target ?? CalculateHandler.TARGET, value));
        }
        catch (e) {
            return Step.next(Ports.ERROR, { ...params, error: { name: 'CalculateError', message: e instanceof Error ? e.message : String(e) } });
        }
    }
    _node(formula) {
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
//# sourceMappingURL=CalculateHandler.js.map