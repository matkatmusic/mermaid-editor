import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';
import { appendInlineDecl } from './source-edit-inline-declarations.ts';

function listEdgesTouching(graph: EditorGraph, id: string) {
    const touchingEdges: EditorEdge[] = [];
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        const touchesRemoved = edge.from === id || edge.to === id;
        if (touchesRemoved)
            touchingEdges.push(edge);
    }
    return touchingEdges;
}

function collectRemovedLineIndexes(graph: EditorGraph, id: string, touchingEdges: EditorEdge[]) {
    const node = graph.nodes.get(id);
    const removedLineIndexes = new Set<number>();
    if (node)
        removedLineIndexes.add(node.lineIndex);
    for (const edge of touchingEdges)
        removedLineIndexes.add(edge.lineIndex);
    return removedLineIndexes;
}

// An arrow that shares a removed line and does not touch the removed node stays.
function buildRetainedEdgeLines(graph: EditorGraph, id: string, removedLineIndexes: Set<number>) {
    const retainedLines: string[] = [];
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        if (!isOnRemovedLine)
            continue;
        if (edge.from === id)
            continue;
        if (edge.to === id)
            continue;
        const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
        retainedLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
    }
    return retainedLines;
}

function appendChoiceNeighborDecls(touchingEdges: EditorEdge[], id: string, graph: EditorGraph, newLines: string[]) {
    for (const edge of touchingEdges) {
        const otherEndpoint = edge.from === id ? edge.to : edge.from;
        if (otherEndpoint !== id)
            appendInlineDecl(edge, otherEndpoint, graph, newLines);
    }
}

// // A choice cannot be removed alone.  Removes one choice and its arrows; the blocks after it stay.
export function buildChoiceRemovedSource(graph: EditorGraph, id: string) {
    const touchingEdges = listEdgesTouching(graph, id);
    const removedLineIndexes = collectRemovedLineIndexes(graph, id, touchingEdges);
    const newLines: string[] = [];
    appendChoiceNeighborDecls(touchingEdges, id, graph, newLines);
    newLines.push(...buildRetainedEdgeLines(graph, id, removedLineIndexes));
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

function buildBridgeEdgeLines(incomingEdges: EditorEdge[], outgoingEdges: EditorEdge[]) {
    const bridgeLines: string[] = [];
    // for (const predecessor of predecessors)
    //   for (const successor of successors)
    //     newLines.push(`  ${predecessor} --> ${successor}`);
    for (const incoming of incomingEdges) {
        for (const outgoing of outgoingEdges) {
            // The text of the arrow in wins over the text of the arrow out.
            const text = incoming.label || outgoing.label;
            const arrow = text ? `-- "${text}" -->` : '-->';
            bridgeLines.push(`  ${incoming.from} ${arrow} ${outgoing.to}`);
        }
    }
    return bridgeLines;
}

function listEdgesByDirection(touchingEdges: EditorEdge[], id: string, isOutgoing: boolean) {
    const directedEdges: EditorEdge[] = [];
    for (const edge of touchingEdges) {
        // A self arrow is neither incoming nor outgoing.
        if (edge.from === edge.to)
            continue;
        const startsAtBlock = edge.from === id;
        if (startsAtBlock === isOutgoing)
            directedEdges.push(edge);
    }
    return directedEdges;
}

function appendBlockNeighborDecls(touchingEdges: EditorEdge[], id: string, graph: EditorGraph, newLines: string[]) {
    for (const edge of touchingEdges) {
        // An arrow from the block to itself gives no parent and no child.
        if (edge.from === edge.to)
            continue;
        const neighborId = edge.from === id ? edge.to : edge.from;
        appendInlineDecl(edge, neighborId, graph, newLines);
    }
}

export function buildBlockRemovedSource(graph: EditorGraph, id: string) {
    const touchingEdges = listEdgesTouching(graph, id);
    const removedLineIndexes = collectRemovedLineIndexes(graph, id, touchingEdges);
    const newLines: string[] = [];
    const incomingEdges = listEdgesByDirection(touchingEdges, id, false);
    const outgoingEdges = listEdgesByDirection(touchingEdges, id, true);
    appendBlockNeighborDecls(touchingEdges, id, graph, newLines);
    newLines.push(...buildBridgeEdgeLines(incomingEdges, outgoingEdges));
    newLines.push(...buildRetainedEdgeLines(graph, id, removedLineIndexes));
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}
