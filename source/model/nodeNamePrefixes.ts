import type { EditorNodeKind } from './editor-types.ts';
import { getSubgraphPrefix } from './subgraph.ts';

// const KIND_PREFIXES: Record<EditorNodeKind, string> = { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_' };
export function getKindPrefixes(): Record<EditorNodeKind | 'subgraph', string> {
    return { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_', subgraph: getSubgraphPrefix() };
}

export function getChoicePrefix(): string {
    return getKindPrefixes().choice;
}
