// import { diagramBox, fullDiagramBtn, functionsOnlyToggle, nextViewPathBtn, onePathViewBtn, outputBox, pathViewControls, previousViewPathBtn, viewPathLabel, codeBox } from './dom.ts';
// import { diagramBox, fullDiagramBtn, functionsOnlyToggle, nextViewPathBtn, onePathViewBtn, outputBox, pathViewControls, previousViewPathBtn, viewPathLabel, codeBox, downstreamViewBtn, downstreamViewControls, backDownstreamViewBtn, resetDownstreamViewBtn } from './dom.ts';
// import { diagramBox, fullDiagramBtn, functionsOnlyToggle, nextViewPathBtn, onePathViewBtn, outputBox, pathViewControls, previousViewPathBtn, viewPathLabel, codeBox, downstreamViewBtn, downstreamViewControls, backDownstreamViewBtn, resetDownstreamViewBtn, copyPathCommandBtn, copyDownstreamCommandBtn } from '../../app/dom.ts';
// import { diagramBox, fullDiagramBtn, nextViewPathBtn, onePathViewBtn, outputBox, previousViewPathBtn, codeBox, downstreamViewBtn, backDownstreamViewBtn, resetDownstreamViewBtn, copyPathCommandBtn, copyDownstreamCommandBtn } from '../../app/dom.ts';
import { diagramBox, nextViewPathBtn, outputBox, filteredRouteViewSelect, previousViewPathBtn, codeBox } from '../../app/dom.ts';
// import { moveNodeToViewportCenter } from './decision-nav.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { showInspectorNotice } from '../edit/editorRename.ts';
// import { renderNodeInspector } from '../../views/inspector/node-inspector.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { buildPathDiagram } from '../../model/pathDiagram.ts';
import { findNeighbourDigits } from '../../model/pathNeighbourDigits.ts';
import { listViewDigits } from '../../model/pathPrintedRoute.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { state } from './state.ts';
// import { state } from '../../app/state.ts';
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

// async function toggleOnePathView() {
async function openOnePathView() {
    const state = getState();
    // if (state.pathView) {
    //     await closePathView();
    //     return;
    // }
    // state.pathView = { kind: 'onePath', anchorId: null, pathNumber: 1, pathIds: null, shownNodeIds: [], protectedIds: [] };
    // state.pathView = { kind: 'onePath', anchorId: null, startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: [] };
    state.filteredRouteView = { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: [] };
    codeBox.readOnly = true;
    await render();
    renderNodeInspector();
    const selectedId = state.selectedEditorNodeId;
    const isSelectedShown = state.filteredRouteView.shownNodeIds.includes(selectedId!);
    const centeredId = isSelectedShown ? selectedId! : state.filteredRouteView.pathIds![0];
    moveNodeToViewportCenter(outputBox, diagramBox, centeredId);
}

// async function moveToViewPath(step: 1 | -1) {
//     state.pathView!.pathNumber! += step;
//     await render();
//     renderNodeInspector();
//     moveNodeToViewportCenter(outputBox, diagramBox, state.pathView!.pathIds![0]);
// }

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

// async function toggleDownstreamView() {
async function openDownstreamView() {
    const state = getState();
    // if (state.pathView) {
    //     await closePathView();
    //     return;
    // }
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

// onePathViewBtn.addEventListener('click', toggleOnePathView);
// fullDiagramBtn.addEventListener('click', closePathView);
export function registerFilteredRouteViewListeners() {
    filteredRouteViewSelect.addEventListener('change', applyFilteredRouteViewChoice);
    previousViewPathBtn.addEventListener('click', moveToPreviousViewPath);
    nextViewPathBtn.addEventListener('click', moveToNextViewPath);
}