// import { codeBox } from '../app/dom.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
// import { phonePath, state } from '../app/state.ts';
import { getChoicesOf } from './route-edges.ts';
import type { PhoneViewState } from './phone-render.ts';

export function findParentNodeId(id: string, edges: Edge[]) {
    let found: Edge | undefined = undefined;
    for (const edge of edges) {
        if (edge[1] === id) {
            found = edge;
            break;
        }
    }
    return found![0];
}

function findNodeDeclarationLine(id: string, source: string) {
    const shapePattern = /^[\[{(]/;
    // for (const s of codeBox.value.split('\n')) {
    for (const rawLine of source.split('\n')) {
        const s = rawLine.trim();
        const startsWithId = s.startsWith(id);
        const looksLikeNode = shapePattern.test(s.slice(id.length));
        const isMatch = startsWithId && looksLikeNode;
        if (isMatch)
            return s;
    }
    return undefined;
}

// export function labelOf(id: string) {
export function getNodeLabel(id: string, source: string) {
    const line = findNodeDeclarationLine(id, source);
    if (!line)
        return id;
    const withoutId = line.slice(id.length);
    const withoutBrackets = withoutId.replace(/^[\[{(]+|[\]})]+$/g, '');
    return withoutBrackets.replace(/"/g, '');
}

function findUnvisitedPredecessor(node: string, edges: Edge[], visited: Set<string>) {
    for (const edge of edges) {
        const isIncoming = edge[1] === node;
        if (isIncoming) {
            const isVisited = visited.has(edge[0]);
            if (isVisited)
                return undefined;
            return edge[0];
        }
    }
    return undefined;
}

function collectPredecessorChain(decisionId: string, edges: Edge[]) {
    const reversed = [decisionId];
    const visited = new Set(reversed);
    let predecessor = findUnvisitedPredecessor(decisionId, edges, visited);
    while (predecessor) {
        reversed.push(predecessor);
        visited.add(predecessor);
        const isPreviousDecision = predecessor.startsWith('Q_') && !predecessor.startsWith('Q_CHOICE');
        if (isPreviousDecision)
            break;
        predecessor = findUnvisitedPredecessor(predecessor, edges, visited);
    }
    return { reversed, visited };
}

export function getContextualDecisionSliceIds(decisionId: string, edges: Edge[]) {
    const { reversed, visited } = collectPredecessorChain(decisionId, edges);
    const ids = reversed.reverse();
    for (const choice of getChoicesOf(decisionId, edges)) {
        const isVisited = visited.has(choice);
        if (!isVisited)
            ids.push(choice);
    }
    return ids;
}

function findRootNodeId(edges: Edge[]) {
    const targetIds = new Set<string>();
    for (const [, to] of edges)
        targetIds.add(to);
    for (const [from] of edges) {
        const isRoot = !targetIds.has(from);
        if (isRoot)
            return from;
    }
    return undefined;
}

function getStartingIds(edges: Edge[], view: PhoneViewState, answers: string[], focusNodeId: string | null) {
    if (focusNodeId)
        return [focusNodeId];
    // const last = state.functionsOnly ? undefined : state.phonePreviewChoiceId ?? phonePath[phonePath.length - 1];
    const last = view.functionsOnly ? undefined : view.phonePreviewChoiceId ?? answers[answers.length - 1];
    if (last)
        return [findParentNodeId(last, edges), last];
    return [findRootNodeId(edges)!];
}

function appendLinearPath(ids: string[], edges: Edge[]) {
    for (;;) {
        const next = getChoicesOf(ids[ids.length - 1], edges);
        if (next.length === 0)
            return ids;
        if (next.length > 1)
            return ids.concat(next);
        const node = next[0];
        const isVisited = ids.includes(node);
        if (isVisited)
            return ids;
        ids.push(node);
    }
}

// export function sliceIds(edges: Edge[]) {
export function getSliceIds(edges: Edge[], view: PhoneViewState, answers: string[]) {
    // const focusNodeId = state.functionsOnly ? null : state.phoneFocusNodeId;
    const focusNodeId = view.functionsOnly ? null : view.phoneFocusNodeId;
    // const hasFocusedDecisionContext = focusNodeId !== null && state.phoneFocusUsesDecisionContext;
    const hasFocusedDecisionContext = focusNodeId !== null && view.phoneFocusUsesDecisionContext;
    if (hasFocusedDecisionContext)
        return getContextualDecisionSliceIds(focusNodeId, edges);
    const startingIds = getStartingIds(edges, view, answers, focusNodeId);
    return appendLinearPath(startingIds, edges);
}

// export function siblingIds(ids: string[], edges: Edge[]) {
export function findSiblingIds(ids: string[], edges: Edge[], view: PhoneViewState, answers: string[]) {
    // const hasDecisionContext = state.phoneFocusUsesDecisionContext || state.phonePreviewChoiceId || phonePath.length;
    const hasDecisionContext = view.phoneFocusUsesDecisionContext || view.phonePreviewChoiceId || answers.length;
    if (!hasDecisionContext)
        return [];
    const found = [];
    for (const [from, to] of edges) {
        const isFromFirst = from === ids[0];
        const isNotSecond = to !== ids[1];
        const isSibling = isFromFirst && isNotSecond;
        if (isSibling)
            found.push(to);
    }
    return found;
}

// export function choicesOf(id: string, edges: Edge[]) {
//   const found = [];
//   for (const [from, to] of edges) {
//     if (from === id)
//       found.push(to);
//   }
//   return found;
// }
// Callers still import it from here.
export { getChoicesOf };


