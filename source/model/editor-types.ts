/* eslint-disable check-file/filename-naming-convention -- more than 100 files import editor-types.ts by this name */
export type EditorNodeKind = 'question' | 'block' | 'choice';

// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const INSPECTOR_TITLES: Record<EditorNodeKind, string> = { question: 'Decision block', block: 'static block', choice: 'choice block' };
// export const CHOICE_REMOVAL_REFUSAL = 'Use "Remove choices" on the decision to remove a choice.';
// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const CHOICE_REMOVAL_REFUSAL = 'Select one choice to use "Remove choice", or use "Remove choices" on the decision.';

export interface EditorNode {
    id: string;
    kind: EditorNodeKind;
    label: string;
    note: string;
    lineIndex: number;
    // A decision written Q_X{{"text"}} shows as a hexagon; Q_X{"text"} shows as a diamond. False for every other kind.
    isHexagon: boolean;
    // Box size in px at 100% zoom, from the `%% ==size==:` line.
    size?: { width: number; height: number };
    // From the node's props line: 1 to 5, 5 is the most important level.
    level?: number;
}

// export const NOTE_PREFIX = '%% ==note==:';
// export const SIZE_PREFIX = '%% ==size==:';
// export const ALIGN_PREFIX = '%% ==align==:';
// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const PROPS_PREFIX = '%% ==props==:';

export type Edge = [string, string];

export interface EditorEdge {
    from: string;
    to: string;
    label?: string;
    lineIndex: number;
}

export interface EditorGraph {
    lines: string[];
    nodes: Map<string, EditorNode>;
    // The arrows between two blocks. An arrow to or from a subgraph id is only in allEdges.
    edges: EditorEdge[];
    allEdges: EditorEdge[];
}

export class EditorValidationError extends Error {
    public readonly problems: string[];
    public constructor(problems: string[]) {
        super(`Invalid diagram:\n${problems.join('\n')}`);
        this.problems = problems;
        this.name = 'EditorValidationError';
    }
}

export interface PendingRemoval {
    questionId: string;
    choices: string[];
    index: number;
}

export interface EditorMetadata {
    fileFormatVersion?: number;
    lastSelectedNodeId: string | null;
    outputScrollLeft?: number;
    outputScrollTop?: number;
    mainZoomPercent?: number;
    phoneViewShown?: boolean;
    drawerFontSizePx?: number;
    inspectorFontSizePx?: number;
    typeColors?: Record<string, string>;
    nodeTypes?: Record<string, string>;
}

// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const DEFAULT_DRAWER_FONT_SIZE_PX = 12;
// The font size of the header buttons.
// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const DEFAULT_INSPECTOR_FONT_SIZE_PX = 11;

// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const EDITOR_METADATA_FENCE = '%%%%====';
// eslint-disable-next-line no-restricted-syntax -- more than 100 files import this value by name
export const EDITOR_METADATA_WARNING = 'DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE';

