import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { buildSourceWithLinesReplaced } from './source-edit-lines-replaced.ts';
import { appendInlineDecl, listIdsWithChoices } from './source-edit-inline-declarations.ts';

interface QuestionRemovalState {
    removedLineIndexes: Set<number>;
    newLines: string[];
    keepSuccessor: string;
    // The text of the last arrow on the kept path.
    keptOutgoingText: string | undefined;
}

interface ChoicesRemovalState {
    removedLineIndexes: Set<number>;
    newLines: string[];
    removedChoiceIds: Set<string>;
}

function createQuestionRemovalState(graph: EditorGraph, questionId: string, keepSuccessor: string): QuestionRemovalState {
    const removedLineIndexes = new Set<number>();
    const questionNode = graph.nodes.get(questionId);
    if (questionNode)
        removedLineIndexes.add(questionNode.lineIndex);
    return { removedLineIndexes, newLines: [], keepSuccessor, keptOutgoingText: undefined };
}

function collectIncomingEdges(graph: EditorGraph, questionId: string, state: QuestionRemovalState): EditorEdge[] {
    // const predecessors: string[] = [];
    const incomingEdges: EditorEdge[] = [];
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        if (edge.to !== questionId)
            continue;
        // predecessors.push(edge.from);
        // An arrow from the decision to itself gives no parent.
        if (edge.from !== questionId)
            incomingEdges.push(edge);
        state.removedLineIndexes.add(edge.lineIndex);
        appendInlineDecl(edge, edge.from, graph, state.newLines);
    }
    return incomingEdges;
}

function removeKeptChoiceEdges(graph: EditorGraph, edge: EditorEdge, state: QuestionRemovalState): void {
    // for (const inner of graph.edges) {
    for (const inner of graph.allEdges) {
        if (inner.from !== edge.to)
            continue;
        state.removedLineIndexes.add(inner.lineIndex);
        if (edge.to === state.keepSuccessor) {
            appendInlineDecl(inner, inner.to, graph, state.newLines);
            state.keepSuccessor = inner.to;
            // keptOutgoingText = inner.label;
            // The arrow to the kept choice gives its text if the arrow out of that choice has none.
            state.keptOutgoingText = inner.label || edge.label;
        }
    }
}

function appendNonChoiceOutgoingEdge(graph: EditorGraph, edge: EditorEdge, state: QuestionRemovalState): void {
    if (edge.to === state.keepSuccessor)
        state.keptOutgoingText = edge.label;
    appendInlineDecl(edge, edge.to, graph, state.newLines);
}

function removeOutgoingEdges(graph: EditorGraph, questionId: string, state: QuestionRemovalState): void {
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        if (edge.from !== questionId)
            continue;
        state.removedLineIndexes.add(edge.lineIndex);
        const targetNode = graph.nodes.get(edge.to);
        const isImmediateChoice = targetNode?.kind === 'choice';
        if (!isImmediateChoice) {
            appendNonChoiceOutgoingEdge(graph, edge, state);
            continue;
        }
        state.removedLineIndexes.add(targetNode!.lineIndex);
        removeKeptChoiceEdges(graph, edge, state);
    }
}

function removeEdgesIntoRemovedIds(graph: EditorGraph, removedIds: Set<string>, state: QuestionRemovalState): void {
    // An arrow into a removed choice goes with it.
    for (const edge of graph.allEdges) {
        const endsOnRemovedId = removedIds.has(edge.to);
        if (endsOnRemovedId)
            state.removedLineIndexes.add(edge.lineIndex);
    }
}

function appendJoinedParentEdges(incomingEdges: EditorEdge[], removedIds: Set<string>, state: QuestionRemovalState): void {
    // for (const predecessor of predecessors)
    //   newLines.push(`  ${predecessor} --> ${keepSuccessor}`);
    for (const incoming of incomingEdges) {
        const startsOnRemovedId = removedIds.has(incoming.from);
        if (startsOnRemovedId)
            continue;
        // const arrow = incoming.label ? `-- "${incoming.label}" -->` : '-->';
        // The text of the arrow in wins over the text of the arrow out.
        const text = incoming.label || state.keptOutgoingText;
        const arrow = text ? `-- "${text}" -->` : '-->';
        state.newLines.push(`  ${incoming.from} ${arrow} ${state.keepSuccessor}`);
    }
}

function appendKeptEdgesOfRemovedLines(graph: EditorGraph, removedIds: Set<string>, state: QuestionRemovalState): void {
    // An arrow that shares a removed line and does not touch a removed node stays.
    for (const edge of graph.allEdges) {
        const isOnRemovedLine = state.removedLineIndexes.has(edge.lineIndex);
        if (!isOnRemovedLine)
            continue;
        const startsOnRemovedId = removedIds.has(edge.from);
        if (startsOnRemovedId)
            continue;
        const endsOnRemovedId = removedIds.has(edge.to);
        if (endsOnRemovedId)
            continue;
        const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
        state.newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
    }
}

export function buildQuestionRemovedSource(graph: EditorGraph, questionId: string, choices: string[], index: number) {
    const state = createQuestionRemovalState(graph, questionId, choices[index]);
    const incomingEdges = collectIncomingEdges(graph, questionId, state);
    removeOutgoingEdges(graph, questionId, state);
    // // A kept choice with no child is removed too, so the parents have nothing to join.
    // if (graph.nodes.get(keepSuccessor)?.kind === 'choice') {
    //   if (keepSuccessor === choices[index])
    //     keepSuccessor = '';
    // }
    const removedIds = listIdsWithChoices(graph, [questionId]);
    removeEdgesIntoRemovedIds(graph, removedIds, state);
    // A kept path that ends on a removed node leaves the parents nothing to join.
    const keepsRemovedId = removedIds.has(state.keepSuccessor);
    if (keepsRemovedId)
        state.keepSuccessor = '';
    if (state.keepSuccessor)
        appendJoinedParentEdges(incomingEdges, removedIds, state);
    appendKeptEdgesOfRemovedLines(graph, removedIds, state);
    return buildSourceWithLinesReplaced(graph, state.removedLineIndexes, state.newLines);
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
