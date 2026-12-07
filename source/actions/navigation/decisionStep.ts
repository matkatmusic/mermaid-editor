import type { EditorGraph, EditorNode } from '../../model/editorTypes.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { getState } from '../../app/state.ts';
import { reportEditorValidationError } from '../../views/main-diagram/renderHelpers.ts';
import { isNodeDrawn } from './filteredRouteViewState.ts';

export function getGraphOrReportError(): EditorGraph | null {
    try {
        return getEditorGraph();
    }
    catch (error) {
        reportEditorValidationError(error);
        return null;
    }
}

function findAnchorIndex(decisions: EditorNode[], graph: EditorGraph): number {
    const state = getState();
    const selected = graph.nodes.get(state.selectedEditorNodeId ?? '');
    const anchorId = selected?.kind === 'question' ? selected.id : state.currentDecisionId;
    for (let i = 0; i < decisions.length; i++) {
        const isAnchor = decisions[i].id === anchorId;
        if (isAnchor)
            return i;
    }
    return -1;
}

function findNextDrawnDecisionIndex(decisions: EditorNode[], startIndex: number, step: 1 | -1): number {
    // A view leaves some decisions out; the buttons skip them.
    let nextIndex = startIndex;
    for (let tried = 0; tried < decisions.length; tried++) {
        nextIndex = (nextIndex + step + decisions.length) % decisions.length;
        const isDrawn = isNodeDrawn(decisions[nextIndex].id);
        if (isDrawn)
            break;
    }
    return nextIndex;
}

export function findDrawnDecisionToMoveTo(decisions: EditorNode[], graph: EditorGraph, step: 1 | -1): EditorNode | undefined {
    const anchorIndex = findAnchorIndex(decisions, graph);
    const nextIndex = findNextDrawnDecisionIndex(decisions, anchorIndex, step);
    const decision = decisions[nextIndex];
    const isDecisionDrawn = isNodeDrawn(decision.id);
    if (isDecisionDrawn)
        return decision;
    return undefined;
}
