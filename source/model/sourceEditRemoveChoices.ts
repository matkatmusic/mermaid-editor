import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { buildSourceWithLinesReplaced } from './sourceEditLinesReplaced.ts';
import { appendInlineDecl } from './sourceEditInlineDeclarations.ts';

interface ChoicesRemovalState {
    removedLineIndexes: Set<number>;
    newLines: string[];
    removedChoiceIds: Set<string>;
}

function removeEdgesTouchingChoice(graph: EditorGraph, edge: EditorEdge, state: ChoicesRemovalState): void {
    const choiceNodeId = edge.to;
    // for (const inner of graph.edges) {
    for (const inner of graph.allEdges) {
        if (inner === edge)
            continue;
        const touchesChoice = inner.from === choiceNodeId || inner.to === choiceNodeId;
        if (!touchesChoice)
            continue;
        state.removedLineIndexes.add(inner.lineIndex);
        const otherEndpoint = inner.from === choiceNodeId ? inner.to : inner.from;
        if (otherEndpoint !== choiceNodeId)
            appendInlineDecl(inner, otherEndpoint, graph, state.newLines);
    }
}

function removeChoiceAndItsEdges(graph: EditorGraph, edge: EditorEdge, state: ChoicesRemovalState): void {
    const choiceNodeId = edge.to;
    state.removedChoiceIds.add(choiceNodeId);
    const choiceNode = graph.nodes.get(choiceNodeId);
    state.removedLineIndexes.add(choiceNode!.lineIndex);
    removeEdgesTouchingChoice(graph, edge, state);
}

function removeEdgesLeavingQuestion(graph: EditorGraph, questionId: string, state: ChoicesRemovalState): void {
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        if (edge.from !== questionId)
            continue;
        state.removedLineIndexes.add(edge.lineIndex);
        const targetNode = graph.nodes.get(edge.to);
        const isImmediateChoice = targetNode?.kind === 'choice';
        if (isImmediateChoice)
            removeChoiceAndItsEdges(graph, edge, state);
        else
            appendInlineDecl(edge, edge.to, graph, state.newLines);
    }
}

function isEdgeKeptFromRemovedLine(edge: EditorEdge, questionId: string, state: ChoicesRemovalState): boolean {
    const isOnRemovedLine = state.removedLineIndexes.has(edge.lineIndex);
    if (!isOnRemovedLine)
        return false;
    if (edge.from === questionId)
        return false;
    // if (removedIds.has(edge.from))
    const startsOnRemovedChoice = state.removedChoiceIds.has(edge.from);
    if (startsOnRemovedChoice)
        return false;
    // if (removedIds.has(edge.to))
    const endsOnRemovedChoice = state.removedChoiceIds.has(edge.to);
    return !endsOnRemovedChoice;
}

function appendKeptEdgesOfRemovedChoiceLines(graph: EditorGraph, questionId: string, state: ChoicesRemovalState): void {
    // const removedIds = listIdsWithChoices(graph, [questionId]);
    // removedIds.delete(questionId);
    // An arrow that shares a removed line stays, if it does not leave the decision and does not touch a removed choice.
    for (const edge of graph.allEdges) {
        const isKept = isEdgeKeptFromRemovedLine(edge, questionId, state);
        if (!isKept)
            continue;
        const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
        state.newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
    }
}

export function buildChoicesRemovedSource(graph: EditorGraph, questionId: string) {
    const state: ChoicesRemovalState = { removedLineIndexes: new Set<number>(), newLines: [], removedChoiceIds: new Set<string>() };
    removeEdgesLeavingQuestion(graph, questionId, state);
    appendKeptEdgesOfRemovedChoiceLines(graph, questionId, state);
    return buildSourceWithLinesReplaced(graph, state.removedLineIndexes, state.newLines);
}
