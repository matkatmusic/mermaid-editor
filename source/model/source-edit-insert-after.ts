import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';
import { buildChoiceId, getNextEditorId } from './source-edit-ids.ts';
import { appendInlineDeclaration } from './source-edit-inline-declarations.ts';
import { replaceOutgoing } from './source-edit-outgoing.ts';

export function buildStaticInsertedAfterSource(graph: EditorGraph, nodeId: string) {
    const staticId = getNextEditorId('B_NEW', graph);
    // const oldDestination = findOutgoingDestination(nodeId, graph);
    const newLines = [`  ${staticId}["New static block"]`];
    // if (oldDestination)
    //   newLines.push(`  ${staticId} --> ${oldDestination}`);
    // Every block that was below the selected block hangs below the new block, and each arrow keeps its text.
    for (const edge of graph.allEdges) {
        if (edge.from !== nodeId)
            continue;
        newLines.push(edge.label ? `  ${staticId} -- "${edge.label}" --> ${edge.to}` : `  ${staticId} --> ${edge.to}`);
    }
    return `${replaceOutgoing(nodeId, staticId, graph)}\n${newLines.join('\n')}`;
}

function listEdgesFromNode(graph: EditorGraph, nodeId: string) {
    const successors: EditorEdge[] = [];
    for (const edge of graph.allEdges) {
        if (edge.from !== nodeId)
            continue;
        successors.push(edge);
    }
    return successors;
}

function buildNewDecisionLines(nodeId: string, decisionId: string, yesId: string, noId: string, isViewOn: boolean) {
    const newLines = [`  ${decisionId}{{"New Decision"}}`, `  ${yesId}["Yes"]`];
    if (!isViewOn)
        newLines.push(`  ${noId}["No"]`);
    newLines.push(`  ${nodeId} --> ${decisionId}`, `  ${decisionId} --> ${yesId}`);
    if (!isViewOn)
        newLines.push(`  ${decisionId} --> ${noId}`);
    return newLines;
}

function appendSuccessorsUnderChoice(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, successors: EditorEdge[], yesId: string) {
    for (const edge of successors) {
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
        newLines.push(`  ${yesId} --> ${edge.to}`);
    }
}

// Replacing one edge segment removes the whole line; restore every other segment so only nodeId's tail changes.
function appendKeptSegments(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, removedLineIndexes: Set<number>, nodeId: string) {
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
        const isFromSource = edge.from === nodeId;
        const shouldKeep = isOnRemovedLine && !isFromSource;
        if (!shouldKeep)
            continue;
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
        newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
    }
}

// isViewOn: a filtered route view keeps the old end point, so the new decision gets one choice there.
export function buildDecisionInsertedAfterSource(graph: EditorGraph, nodeId: string, isViewOn: boolean) {
    const successors = listEdgesFromNode(graph, nodeId);
    const removedLineIndexes = new Set<number>();
    for (const edge of successors)
        removedLineIndexes.add(edge.lineIndex);
    const decisionId = getNextEditorId('Q_NEW', graph);
    const yesId = buildChoiceId(decisionId, 'Y');
    const noId = buildChoiceId(decisionId, 'N');
    const newLines = buildNewDecisionLines(nodeId, decisionId, yesId, noId, isViewOn);
    const restoredIds = new Set<string>();
    appendSuccessorsUnderChoice(newLines, restoredIds, graph, successors, yesId);
    appendKeptSegments(newLines, restoredIds, graph, removedLineIndexes, nodeId);
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildStaticAddedAfterSource(graph: EditorGraph, nodeId: string) {
    const staticId = getNextEditorId('B_NEW', graph);
    return `${replaceOutgoing(nodeId, staticId, graph)}\n  ${staticId}["New static block"]`;
}

export function buildChoiceAddedSource(graph: EditorGraph, nodeId: string) {
    const removedLineIndexes = new Set<number>();
    let suffix = 'NEW';
    let n = 1;
    while (graph.nodes.has(buildChoiceId(nodeId, suffix)))
        suffix = 'NEW' + (++n);
    const choiceId = buildChoiceId(nodeId, suffix);
    const newLines = [`  ${choiceId}["New choice"]`, `  ${nodeId} --> ${choiceId}`];
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}
