// New: registration of the basic handlers
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import {AggregateHandler} from './AggregateHandler.js';
import {AnchorHandler} from './AnchorHandler.js';
import {CalculateHandler} from './CalculateHandler.js';
import {CounterHandler} from './CounterHandler.js';
import {DateTimeHandler} from './DateTimeHandler.js';
import {DebugHandler} from './DebugHandler.js';
import {FieldsHandler} from './FieldsHandler.js';
import {FilterHandler} from './FilterHandler.js';
import {GlobalDataHandler} from './GlobalDataHandler.js';
import {JsonHandler} from './JsonHandler.js';
import {JumpHandler} from './JumpHandler.js';
import {LimitHandler} from './LimitHandler.js';
import {MaxTryHandler} from './MaxTryHandler.js';
import {SortHandler} from './SortHandler.js';
import {StopErrorHandler} from './StopErrorHandler.js';
import {TextHandler} from './TextHandler.js';
import {UniqueHandler} from './UniqueHandler.js';
import {ConditionHandler} from './ConditionHandler.js';
import {EndHandler} from './EndHandler.js';
import {EqualHandler} from './EqualHandler.js';
import {ErrorTriggerHandler} from './ErrorTriggerHandler.js';
import {FieldToHandler} from './FieldToHandler.js';
import {JoinHandler} from './JoinHandler.js';
import {NoOpHandler} from './NoOpHandler.js';
import {ScheduleHandler} from './ScheduleHandler.js';
import {SetHandler} from './SetHandler.js';
import {SplitHandler} from './SplitHandler.js';
import {StartHandler} from './StartHandler.js';
import {SubWorkflowHandler} from './SubWorkflowHandler.js';
import {SwitchHandler} from './SwitchHandler.js';
import {UserTaskHandler} from './UserTaskHandler.js';
import {WaitHandler} from './WaitHandler.js';

/**
 * BasicHandlers - the entry handlers of the core.
 */
export class BasicHandlers {

    /**
     * Register the basic handlers (Start, End, NoOp, Condition, Switch, Set, Split, Join, Aggregate, Wait, SubWorkflow,
     * UserTask, the triggers Schedule / ErrorTrigger (fired by ProcessTriggers), the list and data entries, MaxTry, Anchor / Jump,
     * Debug, GlobalData
     * and Equal / FieldTo of format 1).
     * @param {EntryHandlerRegistry} registry
     * @returns {EntryHandlerRegistry}
     */
    public static register(registry: EntryHandlerRegistry): EntryHandlerRegistry {
        return registry
        .register(new StartHandler())
        .register(new EndHandler())
        .register(new NoOpHandler())
        .register(new ConditionHandler())
        .register(new SwitchHandler())
        .register(new SetHandler())
        .register(new SplitHandler())
        .register(new JoinHandler())
        .register(new AggregateHandler())
        .register(new WaitHandler())
        .register(new SubWorkflowHandler())
        .register(new UserTaskHandler())
        .register(new EqualHandler())
        .register(new FieldToHandler())
        .register(new ScheduleHandler())
        .register(new ErrorTriggerHandler())
        .register(new FilterHandler())
        .register(new SortHandler())
        .register(new LimitHandler())
        .register(new UniqueHandler())
        .register(new FieldsHandler())
        .register(new JsonHandler())
        .register(new TextHandler())
        .register(new DateTimeHandler())
        .register(new CalculateHandler())
        .register(new StopErrorHandler())
        .register(new CounterHandler())
        .register(new MaxTryHandler())
        .register(new AnchorHandler())
        .register(new JumpHandler())
        .register(new DebugHandler())
        .register(new GlobalDataHandler());
    }

}