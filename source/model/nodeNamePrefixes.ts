import type { EditorNodeKind } from './editorTypes.ts';
import { getSubgraphPrefix } from './subgraph.ts';

export function getKindPrefixes(): Record<EditorNodeKind | 'subgraph', string> {
    return { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_', subgraph: getSubgraphPrefix() };
}

export function getChoicePrefix(): string {
    return getKindPrefixes().choice;
}
