// New: basic entry Switch
import {ConditionOperator, SchemaSwitchConfig, type SwitchCase, type SwitchConfig, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {Compare} from './Compare.js';
import {ConditionHandler} from './ConditionHandler.js';

/**
 * Switch - one output port per case (first match wins), else port default. A case compares the field of the Switch
 * with an operator (default equal) and a value or another value (valueFrom), or has rules of its own like a Condition.
 */
export class SwitchHandler implements EntryHandler<SwitchConfig> {

    public readonly type = 'Switch';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaSwitchConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'Value', widget: ConfigWidget.path},
        {path: 'cases', label: 'Cases'},
        {path: 'ignoreCase', label: 'Ignore case'}
    ];
    public readonly docs = [
        'Chooses one of several ports: the first matching case wins, otherwise `default`.',
        '',
        'A case compares the value of the Switch with a fixed value or with another value (equal by default, or *greater than*, *contains*, ...), or has rules of its own like a Condition (all / at least one, groups).',
        '',
        '**Ports:** one per case + `default`.'
    ].join('\n');

    public outputs(config: SwitchConfig): readonly PortDefinition[] {
        return [...config.cases.map((c: SwitchCase): PortDefinition => ({name: c.port})), {name: Ports.DEFAULT}];
    }

    /**
     * Check the cases: unique ports (not default), a field for cases without rules, complete rules.
     * @param {SwitchConfig} config
     * @returns {SwitchConfig}
     */
    public compile(config: SwitchConfig): SwitchConfig {
        const issues: string[] = [];
        const ports = new Set<string>();
        const condition = new ConditionHandler();

        if (config.field !== undefined && config.field !== '') {
            try {
                ParamPath.parse(config.field);
            } catch (e) {
                issues.push(`field: ${e instanceof Error ? e.message : String(e)}`);
            }
        }

        config.cases.forEach((c: SwitchCase, i: number): void => {
            const at = `cases[${i}]: `;

            if (c.port === '' || c.port.toLowerCase() === Ports.DEFAULT) {
                issues.push(`${at}port must not be empty or "${Ports.DEFAULT}"`);
            } else if (ports.has(c.port.toLowerCase())) {
                issues.push(`${at}port "${c.port}" is used twice`);
            }

            ports.add(c.port.toLowerCase());

            if (c.rules !== undefined) {
                try {
                    condition.compile({match: c.match, rules: c.rules});
                } catch (e) {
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
                } catch (e) {
                    issues.push(`${at}${e instanceof Error ? e.message : String(e)}`);
                }
            }
        });

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    /**
     * Does a case match?
     * @param {Params} params
     * @param {SwitchConfig} config
     * @param {SwitchCase} c
     * @returns {boolean}
     */
    public static matches(params: Params, config: SwitchConfig, c: SwitchCase): boolean {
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

    public run(_ctx: RunContext, params: Params, config: SwitchConfig): StepResult {
        const match = config.cases.find((c: SwitchCase): boolean => SwitchHandler.matches(params, config, c));

        return Step.next(match?.port ?? Ports.DEFAULT, params);
    }

}