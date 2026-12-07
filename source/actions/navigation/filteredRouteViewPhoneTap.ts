import type { Edge } from '../../model/editorTypes.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { findUndoDecisionId, isViewLimitingEdits, type FilteredRouteView } from '../../model/filteredRouteViewModel.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getChoicesOf, findParentNodeId } from '../../model/graphSlice.ts';
import { saveEditorViewState } from '../file/editorViewState.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import { isNodeDrawn } from './filteredRouteViewState.ts';
import { clearPhoneFocus, filterDownstreamView, resetDownstreamFilter, removeLastFilterClick } from './filteredRouteViewClicks.ts';

// Draws the view the phone tap chose; a selected block that is no longer drawn loses the selection.
async function renderAfterPhoneTap() {
    await render();
    const state = getState();
    const isSelectionHidden = !!state.selectedEditorNodeId && !isNodeDrawn(state.selectedEditorNodeId);
    if (isSelectionHidden)
        selectEditorNode(null);
    else
        renderNodeInspector();
}

async function executeUndoTapInView(view: FilteredRouteView): Promise<boolean> {
    if (view.kind === 'downstream') {
        const isLimitingEdits = isViewLimitingEdits(view);
        if (!isLimitingEdits)
            return false;
        await removeLastFilterClick();
        return true;
    }
    // One-path view: undo resets the last answered decision. The button is enabled only if one exists.
    view.decisionDigits[findUndoDecisionId(view, getEditorGraph())!] = 0;
    await renderAfterPhoneTap();
    return true;
}

async function executeResetTapInView(view: FilteredRouteView): Promise<boolean> {
    if (view.kind === 'downstream') {
        const isLimitingEdits = isViewLimitingEdits(view);
        if (!isLimitingEdits)
            return false;
        await resetDownstreamFilter();
        return true;
    }
    view.startDigit = 0;
    view.decisionDigits = {};
    await renderAfterPhoneTap();
    return true;
}

// With no filter a revert tap starts no filter; it works as in the full diagram.
function isRevertTapIgnoredInView(view: FilteredRouteView, isRevert: boolean): boolean {
    if (!isRevert)
        return false;
    if (view.kind !== 'downstream')
        return false;
    const isLimitingEdits = isViewLimitingEdits(view);
    return !isLimitingEdits;
}

// A revert tap filters on the decision; a choice tap filters on the choice.
async function executeDownstreamChoiceTap(isRevert: boolean, choiceId: string, decisionId: string): Promise<boolean> {
    const tappedId = isRevert ? decisionId : choiceId;
    selectEditorNode(tappedId);
    saveEditorViewState();
    await filterDownstreamView(tappedId);
    return true;
}

async function executeOnePathChoiceTap(view: FilteredRouteView, choiceId: string, decisionId: string, edges: Edge[]): Promise<boolean> {
    view.decisionDigits[decisionId] = getChoicesOf(decisionId, edges).indexOf(choiceId);
    await renderAfterPhoneTap();
    return true;
}

function collectEditorEdgePairs(): Edge[] {
    const edges: Edge[] = [];
    for (const edge of getEditorGraph().edges)
        edges.push([edge.from, edge.to]);
    return edges;
}

async function executeChoiceTapInView(view: FilteredRouteView, button: HTMLButtonElement): Promise<boolean> {
    const isRevert = button.dataset.revert !== undefined;
    const isIgnored = isRevertTapIgnoredInView(view, isRevert);
    if (isIgnored)
        return false;
    const choiceId = isRevert ? button.dataset.revert!.split(':')[1] : button.dataset.choose!;
    const edges = collectEditorEdgePairs();
    const decisionId = findParentNodeId(choiceId, edges);
    clearPhoneFocus();
    if (view.kind === 'downstream')
        return await executeDownstreamChoiceTap(isRevert, choiceId, decisionId);
    return await executeOnePathChoiceTap(view, choiceId, decisionId, edges);
}

// A phone button tap while a view is on. False means the button acts as without a view.
export async function executePhoneTapInFilteredRouteView(button: HTMLButtonElement): Promise<boolean> {
    const state = getState();
    const view = state.filteredRouteView;
    if (!view)
        return false;
    const isUndo = button.dataset.undo !== undefined;
    if (isUndo)
        return await executeUndoTapInView(view);
    const isReset = button.dataset.resetDecisions !== undefined;
    if (isReset)
        return await executeResetTapInView(view);
    return await executeChoiceTapInView(view, button);
}
