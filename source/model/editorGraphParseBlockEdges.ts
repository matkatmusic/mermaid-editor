import type { EditorEdge } from './editor-types.ts';

export function filterBlockEdges(edges: EditorEdge[], subgraphIds: Set<string>): EditorEdge[] {
    const blockEdges: EditorEdge[] = [];
    for (const edge of edges) {
        const isFromSubgraph = subgraphIds.has(edge.from);
        if (isFromSubgraph)
            continue;
        const isToSubgraph = subgraphIds.has(edge.to);
        if (isToSubgraph)
            continue;
        blockEdges.push(edge);
    }
    return blockEdges;
}
