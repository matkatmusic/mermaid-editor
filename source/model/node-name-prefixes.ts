import type { EditorNodeKind } from './editor-types.ts';
import { SUBGRAPH_PREFIX } from './subgraph.ts';

// const KIND_PREFIXES: Record<EditorNodeKind, string> = { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_' };
export const KIND_PREFIXES: Record<EditorNodeKind | 'subgraph', string> = { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_', subgraph: SUBGRAPH_PREFIX };
export const CHOICE_PREFIX = KIND_PREFIXES.choice;
