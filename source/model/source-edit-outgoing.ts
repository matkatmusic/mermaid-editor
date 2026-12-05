import type { EditorGraph } from './editor-types.ts';
import { getDeclarationSuffix } from './editor-parse.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';

function collectRestoredEndpointDeclarations(edge: EditorGraph['allEdges'][number], graph: EditorGraph, restoredIds: Set<string>, newLines: string[]) {
    for (const endpointId of [edge.from, edge.to]) {
        const endpoint = graph.nodes.get(endpointId);
        const isOnEdgeLine = endpoint?.lineIndex === edge.lineIndex;
        const isNotRestored = !restoredIds.has(endpointId);
        const shouldRestore = isOnEdgeLine && isNotRestored;
        if (shouldRestore) {
            restoredIds.add(endpointId);
            newLines.push(`  ${endpointId}${getDeclarationSuffix(endpoint!)}`);
        }
    }
}

function collectOutgoingRemovalAndRestoredDeclarations(id: string, graph: EditorGraph, removedLineIndexes: Set<number>, newLines: string[]) {
    const restoredIds = new Set<string>();
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        if (edge.from !== id)
            continue;
        removedLineIndexes.add(edge.lineIndex);
        collectRestoredEndpointDeclarations(edge, graph, restoredIds, newLines);
    }
}

function collectKeptEdgeLines(id: string, graph: EditorGraph, removedLineIndexes: Set<number>, newLines: string[]) {
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        const isKept = isOnRemovedLine && edge.from !== id;
        if (isKept) {
            const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
            newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
        }
    }
}

export function buildSourceWithOutgoingChanged(id: string, destination: string | undefined, graph: EditorGraph) {
    const removedLineIndexes = new Set<number>();
    const newLines: string[] = [];
    collectOutgoingRemovalAndRestoredDeclarations(id, graph, removedLineIndexes, newLines);
    collectKeptEdgeLines(id, graph, removedLineIndexes, newLines);
    if (destination)
        newLines.push(`  ${id} --> ${destination}`);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function replaceOutgoing(id: string, destination: string, graph: EditorGraph) {
    return buildSourceWithOutgoingChanged(id, destination, graph);
}

export function removeOutgoing(id: string, graph: EditorGraph) {
    return buildSourceWithOutgoingChanged(id, undefined, graph);
}
