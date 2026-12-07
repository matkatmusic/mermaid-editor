import type { Edge } from './editorTypes.ts';
import type { EditorGraph } from './editorTypes.ts';
import { findRoots } from './pathWalk.ts';

// Every start node (no incoming edge), in the order the edges list them.
// Callers still import it from here.
export { findRoots };

// The first start node: where the phone starts before any answer.

// The start nodes, plus the clicked node when it is in no arrow.
export function listStartNodes(edges: Edge[], graph: EditorGraph, clickedNodeId: string | null) {
    const startNodes = findRoots(edges);
    if (clickedNodeId === null)
        return startNodes;
    const isClickedNodeInGraph = graph.nodes.has(clickedNodeId);
    if (!isClickedNodeInGraph)
        return startNodes;
    const hasArrow = isNodeInAnyEdge(edges, clickedNodeId);
    if (!hasArrow)
        startNodes.push(clickedNodeId);
    return startNodes;
}

function isNodeInAnyEdge(edges: Edge[], nodeId: string) {
    for (const [from, to] of edges) {
        const isArrowStart = from === nodeId;
        const isArrowEnd = to === nodeId;
        const touchesNode = isArrowStart || isArrowEnd;
        if (touchesNode)
            return true;
    }
    return false;
}

// With several start nodes and no click yet, the phone shows a prompt instead of rows.
export function isPhoneAwaitingStartNode(edges: Edge[], graph: EditorGraph, answers: string[], startNodeId: string | null) {
    const roots = listStartNodes(edges, graph, startNodeId);
    const hasSeveralStartNodes = roots.length > 1;
    if (!hasSeveralStartNodes)
        return false;
    const hasNoAnswers = answers.length === 0;
    if (!hasNoAnswers)
        return false;
    return !roots.includes(startNodeId!);
}

export interface PhoneViewState {
    functionsOnly: boolean;
    phoneFocusUsesDecisionContext: boolean;
    phoneFocusNodeId: string | null;
    phonePreviewChoiceId: string | null;
}

export function isPhoneShowingHistory(view: PhoneViewState) {
    const hasFocusedDecision = !view.functionsOnly && view.phoneFocusUsesDecisionContext && !!view.phoneFocusNodeId;
    const hasPreviewChoice = !view.functionsOnly && !!view.phonePreviewChoiceId;
    return !hasFocusedDecision && !hasPreviewChoice;
}
