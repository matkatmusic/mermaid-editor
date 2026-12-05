import type { Edge, EditorGraph } from '../../model/editor-types.ts';

// Drops a phonePath that no longer matches the diagram, like resetBtn does.
export function clearStalePhonePath(phonePath: string[], edges: Edge[]) {
    let phonePathIsStale = false;
    for (const id of phonePath) {
        let idIsInDiagram = false;
        for (const [, to] of edges) {
            const isTarget = to === id;
            if (isTarget)
                idIsInDiagram = true;
        }
        if (!idIsInDiagram)
            phonePathIsStale = true;
    }
    if (phonePathIsStale)
        phonePath.length = 0;
}

function findLastIdWithBranch(edges: Edge[], ids: string[]) {
    const reversedIds = [...ids].reverse();
    for (const rid of reversedIds) {
        let outgoingCount = 0;
        for (const [from] of edges) {
            if (from === rid)
                outgoingCount++;
        }
        const hasBranch = outgoingCount > 1;
        if (hasBranch)
            return rid;
    }
    return undefined;
}

export function findBottomQuestionId(graph: EditorGraph, edges: Edge[], ids: string[], phoneFocusNodeId: string | null | undefined) {
    const focusIsQuestion = phoneFocusNodeId && graph.nodes.get(phoneFocusNodeId)?.kind === 'question';
    if (focusIsQuestion)
        return phoneFocusNodeId;
    return findLastIdWithBranch(edges, ids);
}
