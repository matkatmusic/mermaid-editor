import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { getDeclarationSuffix } from './editor-parse.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';
import { buildChoiceId, getNextEditorId } from './source-edit-ids.ts';
import { appendInlineDecl, appendInlineDeclaration } from './source-edit-inline-declarations.ts';

function collectEdgesIntoNode(graph: EditorGraph, nodeId: string) {
    const removedLineIndexes = new Set<number>();
    const predecessors: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        if (edge.to !== nodeId)
            continue;
        predecessors.push(edge);
        removedLineIndexes.add(edge.lineIndex);
    }
    return { predecessors, removedLineIndexes };
}

function formatEdgeLine(edge: EditorEdge, fromId: string, toId: string) {
    return edge.label ? `  ${fromId} -- "${edge.label}" --> ${toId}` : `  ${fromId} --> ${toId}`;
}

function appendSelectedNodeDeclaration(newLines: string[], removedLineIndexes: Set<number>, graph: EditorGraph, nodeId: string) {
    const selectedNode = graph.nodes.get(nodeId)!;
    const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
    if (isSelectedOnRemovedLine)
        newLines.push(`  ${nodeId}${getDeclarationSuffix(selectedNode)}`);
}

function appendPredecessorLines(newLines: string[], graph: EditorGraph, predecessors: EditorEdge[], targetId: string) {
    for (const edge of predecessors)
        appendInlineDecl(edge, edge.from, graph, newLines);
    for (const edge of predecessors)
        newLines.push(formatEdgeLine(edge, edge.from, targetId));
}

// Removing one segment drops the whole chained line, so recreate its other segments and their inline declarations.
function appendOtherSegmentsOfRemovedLines(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, removedLineIndexes: Set<number>, nodeId: string) {
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        const isIntoSelected = edge.to === nodeId;
        const shouldKeep = isOnRemovedLine && !isIntoSelected;
        if (!shouldKeep)
            continue;
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
        newLines.push(formatEdgeLine(edge, edge.from, edge.to));
    }
}

function appendStaticPredecessorLines(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, predecessors: EditorEdge[], staticId: string) {
    for (const edge of predecessors)
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
    for (const edge of predecessors)
        newLines.push(formatEdgeLine(edge, edge.from, staticId));
}

function listDecisionWithTwoChoicesLines(decisionId: string, yesId: string, noId: string) {
    return [
        `  ${decisionId}{{"New Decision"}}`,
        `  ${yesId}["Yes"]`,
        `  ${noId}["No"]`,
        `  ${decisionId} --> ${yesId}`,
        `  ${decisionId} --> ${noId}`,
    ];
}

// The new block goes between the selected block and every block above it.
export function buildStaticInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
    const { predecessors, removedLineIndexes } = collectEdgesIntoNode(graph, nodeId);
    const staticId = getNextEditorId('B_NEW', graph);
    const newLines: string[] = [`  ${staticId}["New static block"]`];
    const restoredIds = new Set<string>();
    appendSelectedNodeDeclaration(newLines, removedLineIndexes, graph, nodeId);
    restoredIds.add(nodeId);
    appendStaticPredecessorLines(newLines, restoredIds, graph, predecessors, staticId);
    newLines.push(`  ${staticId} --> ${nodeId}`);
    appendOtherSegmentsOfRemovedLines(newLines, restoredIds, graph, removedLineIndexes, nodeId);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// A new block above the selected block; every old arrow stays.
export function buildLeadingStaticAddedSource(graph: EditorGraph, nodeId: string) {
    const staticId = getNextEditorId('B_NEW', graph);
    return buildSourceWithLinesReplaced(graph, new Set(), [`  ${staticId}["New static block"]`, `  ${staticId} --> ${nodeId}`]);
}

export function buildDecisionInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
    const { predecessors, removedLineIndexes } = collectEdgesIntoNode(graph, nodeId);
    const decisionId = getNextEditorId('Q_NEW', graph);
    const newChoiceId = buildChoiceId(decisionId, 'NEW');
    const newLines: string[] = [
        `  ${decisionId}{{"New Decision"}}`,
        `  ${newChoiceId}["New choice"]`,
        `  ${decisionId} --> ${newChoiceId}`,
    ];
    appendSelectedNodeDeclaration(newLines, removedLineIndexes, graph, nodeId);
    appendPredecessorLines(newLines, graph, predecessors, decisionId);
    newLines.push(`  ${newChoiceId} --> ${nodeId}`);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// The decision goes before the selected block: Yes leads to the selected block, No leads nowhere.
export function buildDecisionWithTwoChoicesInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
    const { predecessors, removedLineIndexes } = collectEdgesIntoNode(graph, nodeId);
    const decisionId = getNextEditorId('Q_NEW', graph);
    const yesId = buildChoiceId(decisionId, 'Y');
    const noId = buildChoiceId(decisionId, 'N');
    const newLines = listDecisionWithTwoChoicesLines(decisionId, yesId, noId);
    appendSelectedNodeDeclaration(newLines, removedLineIndexes, graph, nodeId);
    appendPredecessorLines(newLines, graph, predecessors, decisionId);
    newLines.push(`  ${yesId} --> ${nodeId}`);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}
