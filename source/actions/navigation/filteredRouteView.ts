import { diagramBox, nextViewPathBtn, outputBox, filteredRouteViewSelect, previousViewPathBtn, codeBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { buildPathDiagram } from '../../model/pathDiagram.ts';
import { findNeighbourDigits } from '../../model/pathNeighbourDigits.ts';
import { listViewDigits } from '../../model/pathPrintedRoute.ts';
import { render } from '../../views/main-diagram/render.ts';
import { getState } from '../../app/state.ts';
import { selectEditorNode } from '../edit/editorActions.ts';
import { storeViewDigits } from './filteredRouteViewSource.ts';

async function closeFilteredRouteView() {
    const state = getState();
    state.filteredRouteView = null;
    codeBox.readOnly = false;
    await render();
    renderNodeInspector();
    if (state.selectedEditorNodeId)
        moveNodeToViewportCenter(outputBox, diagramBox, state.selectedEditorNodeId);
}

async function openOnePathView() {
    const state = getState();
    state.filteredRouteView = { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: [] };
    codeBox.readOnly = true;
    await render();
    renderNodeInspector();
    const selectedId = state.selectedEditorNodeId;
    const isSelectedShown = state.filteredRouteView.shownNodeIds.includes(selectedId!);
    const centeredId = isSelectedShown ? selectedId! : state.filteredRouteView.pathIds![0];
    moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
}


// The button is disabled when no path lies in that direction.
async function moveToViewPath(step: 1 | -1) {
    const state = getState();
    const view = state.filteredRouteView!;
    const diagram = buildPathDiagram(getEditorGraph());
    storeViewDigits(view, diagram, findNeighbourDigits(diagram, listViewDigits(view, diagram), step)!);
    await render();
    const selectedId = state.selectedEditorNodeId;
    const isSelectionHidden = !!selectedId && !view.shownNodeIds.includes(selectedId);
    // A selected block that the new path does not draw loses the selection.
    if (isSelectionHidden)
        selectEditorNode(null);
    else
        renderNodeInspector();
    moveNodeToViewportCenter(outputBox, diagramBox, view.pathIds![0]);
}

function moveToPreviousViewPath() {
    moveToViewPath(-1);
}

function moveToNextViewPath() {
    moveToViewPath(1);
}

async function openDownstreamView() {
    const state = getState();
    state.filteredRouteView = { kind: 'downstream', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: [] };
    await render();
    renderNodeInspector();
}

// A change from one view to the other closes the first view, then opens the second.
async function applyFilteredRouteViewChoice() {
    const state = getState();
    // Read the choice first: closing a view draws the page, which sets the menu again.
    const choice = filteredRouteViewSelect.value;
    // The menu loses focus, so an arrow key does not change the view.
    filteredRouteViewSelect.blur();
    if (state.filteredRouteView)
        await closeFilteredRouteView();
    if (choice === 'onePath')
        await openOnePathView();
    if (choice === 'downstream')
        await openDownstreamView();
}

export function registerFilteredRouteViewListeners() {
    filteredRouteViewSelect.addEventListener('change', applyFilteredRouteViewChoice);
    previousViewPathBtn.addEventListener('click', moveToPreviousViewPath);
    nextViewPathBtn.addEventListener('click', moveToNextViewPath);
}