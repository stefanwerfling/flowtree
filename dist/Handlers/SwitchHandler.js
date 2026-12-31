import { ConditionOperator, SchemaSwitchConfig, ConfigWidget } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { Compare } from './Compare.js';
import { ConditionHandler } from './ConditionHandler.js';
export class SwitchHandler {
    type = 'Switch';
    version = 1;
    category = 'flow';
    configSchema = SchemaSwitchConfig;
    configHints = [
        { path: 'field', label: 'Value', widget: ConfigWidget.path },
        { path: 'cases', label: 'Cases' },
        { path: 'ignoreCase', label: 'Ignore case' }
    ];
    docs = [
        'Chooses one of several ports: the first matching case wins, otherwise `default`.',
        '',
        'A case compares the value of the Switch with a fixed value or with another value (equal by default, or *greater than*, *contains*, ...), or has rules of its own like a Condition (all / at least one, groups).',
        '',
        '**Ports:** one per case + `default`.'
    ].join('\n');
    outputs(config) {
        return [...config.cases.map((c) => ({ name: c.port })), { name: Ports.DEFAULT }];
    }
    compile(config) {
        const issues = [];
        const ports = new Set();
        const condition = new ConditionHandler();
        if (config.field !== undefined && config.field !== '') {
            try {
                ParamPath.parse(config.field);
            }
            catch (e) {
                issues.push(`field: ${e instanceof Error ? e.message : String(e)}`);
            }
        }
        config.cases.forEach((c, i) => {
            const at = `cases[${i}]: `;
            if (c.port === '' || c.port.toLowerCase() === Ports.DEFAULT) {
                issues.push(`${at}port must not be empty or "${Ports.DEFAULT}"`);
            }
            else if (ports.has(c.port.toLowerCase())) {
                issues.push(`${at}port "${c.port}" is used twice`);
            }
            ports.add(c.port.toLowerCase());
            if (c.rules !== undefined) {
                try {
                    condition.compile({ match: c.match, rules: c.rules });
                }
                catch (e) {
                    issues.push(`${at}${e instanceof Error ? e.message : String(e)}`);
                }
                return;
            }
            if (config.field === undefined || config.field === '') {
                issues.push(`${at}needs the field of the Switch or rules of its own`);
            }
            if (c.valueFrom !== undefined) {
                try {
                    ParamPath.parse(c.valueFrom);
                }
                catch (e) {
                    issues.push(`${at}${e instanceof Error ? e.message : String(e)}`);
                }
            }
        });
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    static matches(params, config, c) {
        if (c.rules !== undefined) {
            return ConditionHandler.group(params, c.match, c.rules);
        }
        if (config.field === undefined || config.field === '') {
            return false;
        }
        const value = ParamPath.get(params, config.field);
        const expected = c.valueFrom === undefined ? c.value : ParamPath.get(params, c.valueFrom);
        if (c.op === undefined || c.op === ConditionOperator.eq) {
            return value !== undefined && Compare.equal(value, expected, config.ignoreCase === true);
        }
        return Compare.test(c.op, value, expected, config.ignoreCase === true);
    }
    run(_ctx, params, config) {
        const match = config.cases.find((c) => SwitchHandler.matches(params, config, c));
        return Step.next(match?.port ?? Ports.DEFAULT, params);
    }
}
//# sourceMappingURL=SwitchHandler.js.map