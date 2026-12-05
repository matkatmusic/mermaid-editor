import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { getDeclarationSuffix } from './editor-parse.ts';

export function appendInlineDecl(edge: EditorEdge, keepEndpointId: string, graph: EditorGraph, newLines: string[]) {
    const node = graph.nodes.get(keepEndpointId);
    const isOnEdgeLine = node?.lineIndex === edge.lineIndex;
    if (isOnEdgeLine)
        newLines.push(`  ${keepEndpointId}${getDeclarationSuffix(node!)}`);
}

export function appendInlineDeclaration(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, edge: EditorEdge, endpointId: string) {
    const node = graph.nodes.get(endpointId);
    const isOnEdgeLine = node?.lineIndex === edge.lineIndex;
    const isNotRestored = !restoredIds.has(endpointId);
    const shouldRestore = isOnEdgeLine && isNotRestored;
    if (shouldRestore) {
        restoredIds.add(endpointId);
        newLines.push(`  ${endpointId}${getDeclarationSuffix(node!)}`);
    }
}

// A decision goes with its choices.
export function listIdsWithChoices(graph: EditorGraph, ids: string[]) {
    const removedIds = new Set(ids);
    for (const edge of graph.allEdges) {
        const isFromRemoved = ids.includes(edge.from);
        const isFromQuestion = graph.nodes.get(edge.from)?.kind === 'question';
        const isToChoice = graph.nodes.get(edge.to)?.kind === 'choice';
        if (!isFromRemoved)
            continue;
        if (!isFromQuestion)
            continue;
        if (isToChoice)
            removedIds.add(edge.to);
    }
    return removedIds;
}
