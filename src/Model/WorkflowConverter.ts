// New: conversion between format 1 (EntryGroup JSON, also exports of the PHP original) and format 2 (WorkflowDefinition)
import {SchemaCompiler, type SchemaErrors} from 'vts';
import {
    EdgeDefinition,
    EntryDefinition,
    EntryLinkV1,
    EntryParamV1,
    EntryUi,
    EntryV1,
    SchemaWorkflowV1,
    WorkflowDefinition,
    WorkflowV1
} from '../Schemas/index.js';
import {ModelException} from './ModelException.js';
import {flattenSchemaErrors} from './ModelIssue.js';
import {WorkflowDefinitionValidator} from './WorkflowDefinitionValidator.js';

/**
 * String keys of EntryUi filled from format 1 params.
 */
export type EntryUiTextKey = 'color' | 'border' | 'connector' | 'icon';

/**
 * Options of WorkflowConverter.fromV1().
 */
export type FromV1Options = {

    /**
     * Version of the created definition, default 1.
     */
    version?: number;

    /**
     * Name, default the description of the start entry.
     */
    name?: string;
};

/**
 * WorkflowConverter - format 1 <-> format 2.
 *
 * Format 1 -> 2:
 * - the group id (= start entry id) becomes the workflow id, every entry keeps its id;
 * - `class` becomes `type` as is (aliases are resolved by the handler registry);
 * - params become `config`, except the format 1 editor params (`color_*`, `icon` -> `ui`) and the format 1
 *   process params (`process_*` -> `meta`); format 1 attributes `position_x/y` -> `ui.x/y`, the others -> `meta`;
 * - a link becomes an edge from the port named like the link: to an entry of the group (`to`) or, if the target is
 *   not part of the group, to an entry outside of it (`target`, e.g. a Connector to another workflow);
 *   links without a target are dropped;
 * - the condition timeout (Unix seconds) becomes `settings.deadline`.
 *
 * toV1() is the inverse for everything format 1 can express (edge ports become link names, link/param ids are new).
 */
export class WorkflowConverter {

    /**
     * format 1 editor params -> EntryUi keys.
     */
    public static readonly V1_UI_PARAMS: Readonly<Record<string, EntryUiTextKey>> = {
        color_body: 'color',
        color_border: 'border',
        color_connector: 'connector',
        icon: 'icon'
    };

    /**
     * format 1 process params (kept in meta under the same name).
     */
    public static readonly V1_META_PARAMS: readonly string[] = [
        'process_responsible_users',
        'process_percent',
        'process_name',
        'process_continue',
        'process_autolink'
    ];

    /**
     * format 1 entry attributes (kept in meta under the same name).
     */
    public static readonly V1_META_ATTRIBUTES = ['version', 'start_type', 'end_status', 'parent_id', 'use_as_entry'] as const;

    /**
     * Validate format 1 data.
     * @param {unknown} data
     * @returns {WorkflowV1}
     */
    public static assertV1(data: unknown): WorkflowV1 {
        const errors: SchemaErrors = [];

        if (!SchemaCompiler.validate(SchemaWorkflowV1, data, errors)) {
            throw new ModelException(flattenSchemaErrors(errors), 'workflow (format 1)');
        }

        return data;
    }

    /**
     * Format 1 -> format 2.
     * @param {unknown} data EntryGroup.toJson() / export of the PHP original
     * @param {FromV1Options} options
     * @returns {WorkflowDefinition}
     */
    public static fromV1(data: unknown, options: FromV1Options = {}): WorkflowDefinition {
        const v1 = WorkflowConverter.assertV1(data);
        const id = v1.id ?? v1.entrys[0]?.id ?? '';
        const ids = new Set<string>(v1.entrys.map((e: EntryV1): string => e.id));
        const edges: EdgeDefinition[] = [];
        const entries = v1.entrys.map((e: EntryV1): EntryDefinition => {
            for (const link of e.links) {
                if (link.entryid === '') {
                    continue;
                }

                edges.push(ids.has(link.entryid) ?
                    {from: {entry: e.id, port: link.name}, to: {entry: link.entryid}} :
                    {from: {entry: e.id, port: link.name}, target: {entry: link.entryid}});
            }

            return WorkflowConverter._entryFromV1(e);
        });

        const def: WorkflowDefinition = {
            format: WorkflowDefinitionValidator.FORMAT,
            id: id,
            version: options.version ?? 1,
            name: options.name ?? v1.entrys.find((e: EntryV1): boolean => e.id === id)?.description ?? '',
            entries: entries,
            edges: edges
        };

        return WorkflowDefinitionValidator.assert(def);
    }

    /**
     * Format 2 -> format 1 (EntryGroupData; import it with EntryGroup.fromJson()).
     * @param {WorkflowDefinition} def
     * @returns {WorkflowV1}
     */
    public static toV1(def: WorkflowDefinition): WorkflowV1 {
        const entrys = def.entries.map((entry: EntryDefinition): EntryV1 => {
            const links = def.edges
            .filter((edge: EdgeDefinition): boolean => edge.from.entry === entry.id)
            .map((edge: EdgeDefinition, i: number): EntryLinkV1 => ({
                id: `${entry.id}-link-${i}`,
                name: edge.from.port,
                entryid: edge.to?.entry ?? edge.target?.entry ?? ''
            }));

            return WorkflowConverter._entryToV1(entry, def.id, links);
        });

        return {id: def.id, count: entrys.length, entrys: entrys};
    }

    /**
     * One entry, format 1 -> 2.
     * @param {EntryV1} e
     * @returns {EntryDefinition}
     */
    protected static _entryFromV1(e: EntryV1): EntryDefinition {
        const config: Record<string, unknown> = {};
        const ui: EntryUi = {};
        const meta: Record<string, unknown> = {};

        for (const param of e.params) {
            const uiKey = WorkflowConverter.V1_UI_PARAMS[param.name];

            if (uiKey !== undefined && typeof param.value === 'string') {
                ui[uiKey] = param.value;
            } else if (WorkflowConverter.V1_META_PARAMS.includes(param.name)) {
                meta[param.name] = param.value;
            } else if (param.name !== '') {
                config[param.name] = param.value;
            }
        }

        if (e.position_x !== undefined) {
            ui.x = Number(e.position_x);
        }

        if (e.position_y !== undefined) {
            ui.y = Number(e.position_y);
        }

        for (const key of WorkflowConverter.V1_META_ATTRIBUTES) {
            if (e[key] !== undefined) {
                meta[key] = e[key];
            }
        }

        const entry: EntryDefinition = {id: e.id, type: e.class, typeVersion: 1, config: config};

        if (e.description !== '') {
            entry.name = e.description;
        }

        if (e.timeout !== undefined) {
            entry.settings = {deadline: e.timeout};
        }

        if (Object.keys(ui).length > 0) {
            entry.ui = ui;
        }

        if (Object.keys(meta).length > 0) {
            entry.meta = meta;
        }

        return entry;
    }

    /**
     * One entry, format 2 -> 1.
     * @param {EntryDefinition} entry
     * @param {string} groupId
     * @param {EntryLinkV1[]} links
     * @returns {EntryV1}
     */
    protected static _entryToV1(entry: EntryDefinition, groupId: string, links: EntryLinkV1[]): EntryV1 {
        const params: EntryParamV1[] = Object.entries(entry.config).map(([name, value]: [string, unknown]): EntryParamV1 => ({id: null, name: name, value: value}));
        const meta = entry.meta ?? {};
        const v1: EntryV1 = {id: entry.id, class: entry.type, groupid: groupId, description: entry.name ?? '', params: params, links: links};

        for (const [param, uiKey] of Object.entries(WorkflowConverter.V1_UI_PARAMS)) {
            const value = entry.ui?.[uiKey];

            if (value !== undefined) {
                params.push({id: null, name: param, value: value});
            }
        }

        for (const name of WorkflowConverter.V1_META_PARAMS) {
            if (meta[name] !== undefined) {
                params.push({id: null, name: name, value: meta[name]});
            }
        }

        if (entry.ui?.x !== undefined) {
            v1.position_x = entry.ui.x;
        }

        if (entry.ui?.y !== undefined) {
            v1.position_y = entry.ui.y;
        }

        if (typeof meta.version === 'string') {
            v1.version = meta.version;
        }

        if (typeof meta.start_type === 'string') {
            v1.start_type = meta.start_type;
        }

        if (typeof meta.end_status === 'string') {
            v1.end_status = meta.end_status;
        }

        if (typeof meta.parent_id === 'string') {
            v1.parent_id = meta.parent_id;
        }

        if (typeof meta.use_as_entry === 'boolean') {
            v1.use_as_entry = meta.use_as_entry;
        }

        if (entry.settings?.deadline !== undefined) {
            v1.timeout = entry.settings.deadline;
        }

        return v1;
    }

}