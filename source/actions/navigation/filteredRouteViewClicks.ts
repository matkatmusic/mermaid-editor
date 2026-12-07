import { diagramBox, outputBox, codeBox, backDownstreamViewBtn, resetDownstreamViewBtn } from '../../app/dom.ts';
import type { Edge } from '../../model/editorTypes.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import type { FilteredRouteView } from '../../model/filteredRouteViewModel.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import { addFilterClick } from '../../model/filteredRouteViewModelFilterClick.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { findParentNodeId } from '../../model/graphSlice.ts';

function getEditorGraphEdgePairs(): Edge[] {
    const edgePairs: Edge[] = [];
    for (const edge of getEditorGraph().edges)
        edgePairs.push([edge.from, edge.to]);
    return edgePairs;
}

function computeNextClickedIds(view: FilteredRouteView, nodeId: string): string[] {
    const isNodeShown = view.shownNodeIds.includes(nodeId);
    if (isNodeShown)
        return addFilterClick(view.clickedIds, view.protectedIds, nodeId);
    // A phone tap on a choice that is not drawn switches the branch at its decision.
    const decisionId = findParentNodeId(nodeId, getEditorGraphEdgePairs());
    return [...addFilterClick(view.clickedIds, view.protectedIds, decisionId), nodeId];
}

// A plain click on a block in the downstream view.
export async function filterDownstreamView(nodeId: string) {
    const state = getState();
    const view = state.filteredRouteView!;
    const nextClickedIds = computeNextClickedIds(view, nodeId);
    if (nextClickedIds !== view.clickedIds) {
        view.clickHistory.push(view.clickedIds);
        view.clickedIds = nextClickedIds;
    }
    codeBox.readOnly = true;
    await render();
    renderNodeInspector();
    moveNodeToViewportCenter(outputBox, diagramBox, nodeId);
}

export async function removeLastFilterClick() {
    const state = getState();
    const view = state.filteredRouteView!;
    view.clickedIds = view.clickHistory.pop()!;
    codeBox.readOnly = isViewLimitingEdits(view);
    if (!view.clickedIds.length)
        clearPhoneAnswers();
    await render();
    renderNodeInspector();
}

export async function resetDownstreamFilter() {
    const state = getState();
    const view = state.filteredRouteView!;
    view.clickedIds = [];
    view.clickHistory = [];
    codeBox.readOnly = false;
    clearPhoneAnswers();
    await render();
    renderNodeInspector();
}

export function clearPhoneFocus() {
    const state = getState();
    state.phoneFocusNodeId = null;
    state.phoneFocusUsesDecisionContext = false;
    state.phonePreviewChoiceId = null;
}

// An empty filter shows the start in the phone, as the full diagram does.
function clearPhoneAnswers() {
    const state = getState();
    const phonePath = getPhonePath();
    phonePath.length = 0;
    state.phoneStartNodeId = null;
    clearPhoneFocus();
}

// onePathViewBtn.addEventListener('click', toggleOnePathView);
// downstreamViewBtn.addEventListener('click', toggleDownstreamView);
// backDownstreamViewBtn.addEventListener('click', removeLastFilterClick);
// resetDownstreamViewBtn.addEventListener('click', resetDownstreamFilter);
export function registerFilteredRouteViewClickListeners() {
    backDownstreamViewBtn.addEventListener('click', removeLastFilterClick);
    resetDownstreamViewBtn.addEventListener('click', resetDownstreamFilter);
}
