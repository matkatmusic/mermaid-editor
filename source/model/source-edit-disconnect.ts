import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';
import { appendInlineDeclaration, listIdsWithChoices } from './source-edit-inline-declarations.ts';

function collectLineIndexesOfRemovedBlocksAndTheirArrows(graph: EditorGraph, removedIds: Set<string>) {
    const removedLineIndexes = new Set<number>();
    for (const id of removedIds)
        removedLineIndexes.add(graph.nodes.get(id)!.lineIndex);
    for (const edge of graph.allEdges) {
        const startsAtRemovedBlock = removedIds.has(edge.from);
        const endsAtRemovedBlock = removedIds.has(edge.to);
        if (startsAtRemovedBlock)
            removedLineIndexes.add(edge.lineIndex);
        if (endsAtRemovedBlock)
            removedLineIndexes.add(edge.lineIndex);
    }
    return removedLineIndexes;
}

function appendKeptBlockDeclarations(graph: EditorGraph, removedIds: Set<string>, removedLineIndexes: Set<number>, newLines: string[]) {
    const restoredIds = new Set<string>(removedIds);
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        if (!isOnRemovedLine)
            continue;
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
    }
}

function appendArrow(newLines: string[], edge: EditorEdge) {
    const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
    newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
}

// An arrow that shares a removed line and touches no removed block stays.
function appendKeptArrows(graph: EditorGraph, removedIds: Set<string>, removedLineIndexes: Set<number>, newLines: string[]) {
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        if (!isOnRemovedLine)
            continue;
        const startsAtRemovedBlock = removedIds.has(edge.from);
        if (startsAtRemovedBlock)
            continue;
        const endsAtRemovedBlock = removedIds.has(edge.to);
        if (endsAtRemovedBlock)
            continue;
        appendArrow(newLines, edge);
    }
}

// Removes the blocks and every arrow into them and out of them. No arrow is added.
export function buildSourceWithNodesDisconnected(graph: EditorGraph, ids: string[]) {
    const removedIds = listIdsWithChoices(graph, ids);
    const removedLineIndexes = collectLineIndexesOfRemovedBlocksAndTheirArrows(graph, removedIds);
    const newLines: string[] = [];
    appendKeptBlockDeclarations(graph, removedIds, removedLineIndexes, newLines);
    appendKeptArrows(graph, removedIds, removedLineIndexes, newLines);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}
