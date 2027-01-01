// New: registration of the basic handlers
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import {AggregateHandler} from './AggregateHandler.js';
import {ConditionHandler} from './ConditionHandler.js';
import {EndHandler} from './EndHandler.js';
import {EqualHandler} from './EqualHandler.js';
import {ErrorTriggerHandler} from './ErrorTriggerHandler.js';
import {FieldToHandler} from './FieldToHandler.js';
import {JoinHandler} from './JoinHandler.js';
import {NoOpHandler} from './NoOpHandler.js';
import {RespondWebhookHandler} from './RespondWebhookHandler.js';
import {ScheduleHandler} from './ScheduleHandler.js';
import {SetHandler} from './SetHandler.js';
import {SplitHandler} from './SplitHandler.js';
import {StartHandler} from './StartHandler.js';
import {SubWorkflowHandler} from './SubWorkflowHandler.js';
import {SwitchHandler} from './SwitchHandler.js';
import {UserTaskHandler} from './UserTaskHandler.js';
import {WaitHandler} from './WaitHandler.js';
import {WebhookHandler} from './WebhookHandler.js';

/**
 * Register the basic handlers (Start, End, NoOp, Condition, Switch, Set, Split, Join, Aggregate, Wait, SubWorkflow,
 * UserTask, the triggers Schedule / Webhook / ErrorTrigger with RespondWebhook, and Equal / FieldTo of format 1).
 * The triggers are fired by the node (flowtree-node); the runtime only passes their params on.
 * @param {EntryHandlerRegistry} registry
 * @returns {EntryHandlerRegistry}
 */
export const registerBasicHandlers = (registry: EntryHandlerRegistry): EntryHandlerRegistry => registry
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
.register(new WebhookHandler())
.register(new ErrorTriggerHandler())
.register(new RespondWebhookHandler());