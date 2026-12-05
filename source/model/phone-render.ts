// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
import type { EditorGraph } from './editor-types.ts';
// import { phonePath, state } from '../app/state.ts';
import { findRoots } from './path-walk.ts';

// Every start node (no incoming edge), in the order the edges list them.
// export function findRoots(edges: Edge[]) {
//   const roots: string[] = [];
//   for (const [candidate] of edges) {
//     let hasIncoming = false;
//     for (const [, to] of edges) {
//       const targetsCandidate = to === candidate;
//       if (targetsCandidate) {
//         hasIncoming = true;
//         break;
//       }
//     }
//     const isNewRoot = !hasIncoming && !roots.includes(candidate);
//     if (isNewRoot)
//       roots.push(candidate);
//   }
//   return roots;
// }
// Callers still import it from here.
export { findRoots };

// The first start node: where the phone starts before any answer.
// export function findRoot(edges: Edge[]) {
//   return findRoots(edges)[0];
// }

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
// export function isPhoneAwaitingStartNode(edges: Edge[]) {
// export function isPhoneAwaitingStartNode(edges: Edge[], answers: string[], startNodeId: string | null) {
export function isPhoneAwaitingStartNode(edges: Edge[], graph: EditorGraph, answers: string[], startNodeId: string | null) {
    // const roots = findRoots(edges);
    const roots = listStartNodes(edges, graph, startNodeId);
    const hasSeveralStartNodes = roots.length > 1;
    if (!hasSeveralStartNodes)
        return false;
    // const hasNoAnswers = phonePath.length === 0;
    const hasNoAnswers = answers.length === 0;
    if (!hasNoAnswers)
        return false;
    // return !roots.includes(state.phoneStartNodeId!);
    return !roots.includes(startNodeId!);
}

export interface PhoneViewState {
    functionsOnly: boolean;
    phoneFocusUsesDecisionContext: boolean;
    phoneFocusNodeId: string | null;
    phonePreviewChoiceId: string | null;
}

// export function isPhoneShowingHistory() {
export function isPhoneShowingHistory(view: PhoneViewState) {
    // const hasFocusedDecision = !state.functionsOnly && state.phoneFocusUsesDecisionContext && !!state.phoneFocusNodeId;
    const hasFocusedDecision = !view.functionsOnly && view.phoneFocusUsesDecisionContext && !!view.phoneFocusNodeId;
    // const hasPreviewChoice = !state.functionsOnly && !!state.phonePreviewChoiceId;
    const hasPreviewChoice = !view.functionsOnly && !!view.phonePreviewChoiceId;
    return !hasFocusedDecision && !hasPreviewChoice;
}
