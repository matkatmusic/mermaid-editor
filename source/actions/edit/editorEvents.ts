// import { codeBox, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectBtn, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectToggle, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectToggle, diagramBox, multiCopyIdsBtn, nodeCopyIdBtn, outputBox, phoneDiagramBox } from '../../app/dom.ts';
import { codeBox, multiCopyIdsBtn, nodeCopyIdBtn, outputBox } from '../../app/dom.ts';
// import { getNodeId } from '../../views/main-diagram/renderHelpers.ts';
import { getNodeId, getSubgraphId } from '../../views/main-diagram/renderHelpers.ts';
import { selectEditorNode } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
import { selectPhonePathToNode } from '../navigation/phonePathSelection.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { selectNodeSourceLine } from '../../views/editor-drawer/sourceLines.ts';
import { saveEditorViewState } from '../file/editorViewState.ts';
// import { connectNodesWithShiftClick } from './editor-connect.ts';
// import { toggleNodeInSelection } from './editorMultiselect.ts';
import { getSelectedNodeIds, toggleNodeInSelection } from './editorMultiselect.ts';
import { blockMoveWhileNodeNameIsInvalid } from './editorRename.ts';
import { isCommandKeyHeld } from '../../model/keyNames.ts';
import './editorKeys.ts';
import './editorInspectorEvents.ts';
import './editorClassEvents.ts';
import './editorClassesDialog.ts';
import './editorPhoneChoiceEvents.ts';
import './editorPhoneRowEvents.ts';
import { filterDownstreamView } from '../navigation/filteredRouteViewClicks.ts';

// async function copyNodeIdsOnSelect(event: MouseEvent, ids: string[]) {
//   // Only the user's click copies; a click that the program makes does not.
//   if (event.isTrusted) {
//     // if (copyIdOnSelectBtn.getAttribute('aria-pressed') === 'true') {
//     if (copyIdOnSelectToggle.checked) {
//       if (ids.length)
//         await navigator.clipboard.writeText(ids.join('\n'));
//     }
//   }
// }

function selectSubgraph(id: string) {
    selectNodeSourceLine(id);
    selectEditorNode(null, id);
    saveEditorViewState();
}

function renderSelectedNode(id: string) {
    // selectPhonePathToNode(id, parseEdges(codeBox.value), getEditorGraph());
    // A view sets the phone path itself in render().
    const state = getState();
    if (!state.filteredRouteView)
        selectPhonePathToNode(id, parseEdges(codeBox.value), getEditorGraph());
    render();
}

function selectPlainClickedNode(id: string | null, isRightClick: boolean) {
    // state.connectFromNodeId = null;
    if (id)
        selectNodeSourceLine(id);
    selectEditorNode(id);
    saveEditorViewState();
    if (!id)
        return;
    // copyNodeIdsOnSelect(event, [id]);
    // In the downstream view a plain click filters; shift-click and command-click returned above.
    const state = getState();
    const isDownstreamView = state.filteredRouteView?.kind === 'downstream';
    // A right-click selects the block for the menu and does not filter.
    const isFilteringClick = isDownstreamView && !isRightClick;
    if (isFilteringClick) {
        filterDownstreamView(id);
        return;
    }
    renderSelectedNode(id);
}

function getClickedNodeId(event: MouseEvent) {
    const nodeEl = (event.target as HTMLElement).closest('g.node');
    return nodeEl ? getNodeId(nodeEl) : null;
}

function selectSubgraphOrPlainClickedNode(event: MouseEvent, id: string | null, isRightClick: boolean) {
    const subgraphEl = (event.target as HTMLElement).closest('g.cluster');
    if (subgraphEl) {
        selectSubgraph(getSubgraphId(subgraphEl));
        return;
    }
    selectPlainClickedNode(id, isRightClick);
}

// export const selectClickedNode = (event: MouseEvent) => {
// Shift-click linking is off: the Link button of the multiple-node inspector adds an arrow.
// if (event.shiftKey) {
//   if (id) {
//     const selectedIdBefore = state.selectedEditorNodeId;
//     connectNodesWithShiftClick(id);
//     // Only a first shift-click selects; a connecting one copies nothing.
//     if (!selectedIdBefore) {
//       if (state.selectedEditorNodeId === id)
//         copyNodeIdsOnSelect(event, [id]);
//     }
//     return;
//   }
// }
// if (event.metaKey) {
export function selectClickedNode(event: MouseEvent, isRightClick = false) {
    const moveIsRefused = blockMoveWhileNodeNameIsInvalid();
    if (moveIsRefused)
        return;
    const id = getClickedNodeId(event);
    const isCommandClickOnNode = isCommandKeyHeld(event) && id !== null;
    if (isCommandClickOnNode) {
        toggleNodeInSelection(id);
        // copyNodeIdsOnSelect(event, getSelectedNodeIds());
        return;
    }
    selectSubgraphOrPlainClickedNode(event, id, isRightClick);
}

async function copyShownNodeId() {
    await navigator.clipboard.writeText(nodeCopyIdBtn.dataset.fullId!);
}

async function copySelectedNodeIds() {
    await navigator.clipboard.writeText(getSelectedNodeIds().join('\n'));
}

// A Shift mouse-down makes the browser extend the text selection from the Editor drawer to the click.
function blockTextSelectionOnShiftMouseDown(event: MouseEvent) {
    if (event.shiftKey)
        event.preventDefault();
}

export function registerEditorEvents() {
    outputBox.addEventListener('click', selectClickedNode);
    nodeCopyIdBtn.addEventListener('click', copyShownNodeId);
    multiCopyIdsBtn.addEventListener('click', copySelectedNodeIds);
    outputBox.addEventListener('mousedown', blockTextSelectionOnShiftMouseDown);
}
