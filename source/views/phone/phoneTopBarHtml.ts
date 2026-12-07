import type { Edge } from '../../model/editorTypes.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { listStartNodes } from '../../model/phoneRender.ts';
import { findUndoDecisionId, isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';

// With one start block, a chosen start changes nothing on screen.
function computeHasChosenStart(edges: Edge[], graph: EditorGraph) {
    const state = getState();
    const startNodes = listStartNodes(edges, graph, state.phoneStartNodeId);
    // if (findRoots(edges).length > 1)
    if (startNodes.length > 1)
        return state.phoneStartNodeId !== null;
    return false;
}

function computeFilteredViewButtons(graph: EditorGraph, fallback: { canUndo: boolean; canReset: boolean }) {
    const state = getState();
    const view = state.filteredRouteView;
    if (view?.kind === 'onePath') {
        const canUndo = findUndoDecisionId(view, graph) !== undefined;
        return { canUndo, canReset: canUndo || view.startDigit !== 0 };
    }
    if (view?.kind === 'downstream') {
        const isLimiting = isViewLimitingEdits(view);
        // With a filter on, the phone Undo and Reset are the view's Back and Reset.
        if (isLimiting)
            return { canUndo: view.clickHistory.length > 0, canReset: true };
    }
    return fallback;
}

// The one rule for the phone top bar: a button is enabled only when it has an action to take.
// function buildTopBarHtml(graph: EditorGraph, rowCount: number) {
export function buildTopBarHtml(edges: Edge[], graph: EditorGraph, rowCount: number) {
    const state = getState();
    const phonePath = getPhonePath();
    const canUndo = phonePath.length > 0;
    // let canReset = canUndo || state.phoneStartNodeId !== null || state.phoneFocusNodeId !== null;
    const canReset = canUndo || computeHasChosenStart(edges, graph) || state.phoneFocusNodeId !== null;
    const canWritePath = rowCount > 0;
    const buttons = computeFilteredViewButtons(graph, { canUndo, canReset });
    const undoAttribute = buttons.canUndo ? '' : ' disabled';
    const resetAttribute = buttons.canReset ?'' : ' disabled';
    const writePathAttribute = canWritePath ? '' : ' disabled';
    return `<div id="phoneTopBar"><button type="button" class="phone-undo" data-undo${undoAttribute}>&#8630; Undo</button><button type="button" class="phone-undo" data-reset-decisions${resetAttribute}>Reset decisions</button><button type="button" class="phone-undo" data-write-path${writePathAttribute}>Write path</button></div>`;
}
