// import { codeBox, multiClassPickerList, multiDecisionShapeSwitch, multiLinkBtn, multiNodeAlignRow, multiNodeButtons, multiNodeLevelSelect, multiSwapBtn } from '../../app/dom.ts';
import { codeBox, multiClassPickerList, multiDecisionShapeSwitch, multiNodeAlignRow, multiNodeLevelSelect } from '../../app/dom.ts';
import { state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import type { Alignment, Justification } from '../../model/node-align.ts';
import { buildSourceWithNodesSwapped } from '../../model/source-edit.ts';
import { renderNodeInspector } from '../../views/inspector/node-inspector.ts';
import { renderEditorSelection } from '../../views/main-diagram/render-helpers.ts';
// import { refuseEditInPathView } from '../navigation/path-view.ts';
import { isNodeDrawn } from '../navigation/filtered-route-view.ts';
import { setNodeClass } from './class-defs.ts';
// import { buildSourceWithArrowAdded } from './editor-connect.ts';
// import { buildSourceWithNodesLinked } from './editor-connect.ts';
import { buildSourceWithNodesLinked, isAlreadyLinked } from './editor-connect.ts';
// import { buildSourceWithArrowMoved, findDetachMove, type ArrowMove } from './editor-connect.ts';
// import { multiDetachBtn } from '../../app/dom.ts';
import { buildSourceWithArrowMoved, findDetachMove, findMergeMove, type ArrowMove } from './editor-connect.ts';
// import { multiDetachBtn, multiMergeBtn } from '../../app/dom.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { appendEditorAction, applyEditorSource, selectEditorNode } from './editor-actions.ts';
import { updateDecisionShape, updateNodeLevel } from './editor-commit.ts';
import { setNodeAlignment, setNodeJustification } from './editor-node-align.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from './editor-remove.ts';

// applyEditorSource ends with an empty selection; the panel keeps its blocks.
async function applySourceAndKeepSelection(source: string, ids: string[]) {
    await applyEditorSource(source);
    // state.multiSelectedNodeIds = ids;
    // A view can leave out a selected block after the change.
    // state.multiSelectedNodeIds = ids.filter(isNodeDrawn);
    const drawnIds = ids.filter(isNodeDrawn);
    if (drawnIds.length <= 1) {
        selectEditorNode(drawnIds[0] ?? null);
        return;
    }
    state.multiSelectedNodeIds = drawnIds;
    renderEditorSelection();
    renderNodeInspector();
}

// The single-node edits between the two queued steps change the text only, so all of them make one undo step and one save.
function applyNodeEditsAsOneStep(appendNodeEdit: (id: string) => void) {
    const ids = [...state.multiSelectedNodeIds];
    let sourceBefore = '';
    async function startCollectingEdits() {
        sourceBefore = codeBox.value;
        state.isCollectingEdits = true;
    }
    async function saveCollectedEdits() {
        state.isCollectingEdits = false;
        if (codeBox.value === sourceBefore)
            return;
        await applySourceAndKeepSelection(codeBox.value, ids);
    }
    appendEditorAction(startCollectingEdits);
    for (const id of ids)
        appendNodeEdit(id);
    appendEditorAction(saveCollectedEdits);
}

function writeLevelOfSelectedNodes() {
    const choice = multiNodeLevelSelect.value;
    applyNodeEditsAsOneStep((id) => updateNodeLevel(id, choice));
}

function writeAlignOfSelectedNodes(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest('button');
    if (!button)
        return;
    const { justification, alignment } = button.dataset;
    if (justification)
        applyNodeEditsAsOneStep((id) => setNodeJustification(id, justification as Justification));
    if (alignment)
        applyNodeEditsAsOneStep((id) => setNodeAlignment(id, alignment as Alignment));
}

function writeShapeOfSelectedNodes() {
    const isHexagon = !multiDecisionShapeSwitch.checked;
    const graph = getEditorGraph();
    // A decision that already has the shape stays: the single-node edit would remove its stored size.
    applyNodeEditsAsOneStep((id) => {
        if (graph.nodes.get(id)!.isHexagon !== isHexagon)
            updateDecisionShape(id, isHexagon);
    });
}

function writeClassOfSelectedNodes(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button.class-picker-row');
    if (!button)
        return;
    multiClassPickerList.hidden = true;
    // The "(none)" row has no class name.
    const className = button.dataset.className ?? null;
    applyNodeEditsAsOneStep((id) => appendEditorAction(() => setNodeClass(id, className)));
}

function removeSelectedNodes(event: MouseEvent) {
    const action = (event.target as HTMLElement).closest('button')?.dataset.action;
    if (action === 'remove')
        removeNodesAndConnectParentsToChild([...state.multiSelectedNodeIds]);
    else if (action === 'remove-disconnect-child')
        removeNodesAndDisconnectChild([...state.multiSelectedNodeIds]);
}

export function swapSelectedNodes() {
    // A filtered route view allows this change.
    // if (refuseEditInPathView('changeDestination', null))
    //     return;
    const ids = [...state.multiSelectedNodeIds];
    async function applySwap() {
        await applySourceAndKeepSelection(buildSourceWithNodesSwapped(getEditorGraph(), ids[0], ids[1]), ids);
    }
    appendEditorAction(applySwap);
}

// One arrow from the node that was selected first to the node that was selected second.
export function linkSelectedNodes() {
    // if (refuseEditInPathView('connectNodes', null))
    //     return;
    const ids = [...state.multiSelectedNodeIds];
    async function applyLink() {
        // await applySourceAndKeepSelection(buildSourceWithArrowAdded(getEditorGraph(), ids[0], ids[1]), ids);
        // await applySourceAndKeepSelection(buildSourceWithNodesLinked(getEditorGraph(), ids[0], ids[1]), ids);
        const graph = getEditorGraph();
        // A second fast push comes before the button is off.
        if (isAlreadyLinked(graph, ids[0], ids[1]))
            return;
        await applySourceAndKeepSelection(buildSourceWithNodesLinked(graph, ids[0], ids[1]), ids);
    }
    appendEditorAction(applyLink);
}

export function moveArrowOfSelectedNodes(findMove: (graph: EditorGraph, ids: string[]) => ArrowMove | string) {
    // if (refuseEditInPathView('changeDestination', null))
    //     return;
    const ids = [...state.multiSelectedNodeIds];
    async function applyMove() {
        const graph = getEditorGraph();
        const move = findMove(graph, ids);
        // A second fast push comes before the button is off.
        if (typeof move === 'string')
            return;
        await applySourceAndKeepSelection(buildSourceWithArrowMoved(graph, move), ids);
    }
    appendEditorAction(applyMove);
}

// function detachSelectedNode() {
//     moveArrowOfSelectedNodes(findDetachMove);
// }
// One of the two buttons moves into the place of the other, so the second push of a double push does nothing.
function detachSelectedNode(event: MouseEvent) {
    if (event.detail > 1)
        return;
    moveArrowOfSelectedNodes(findDetachMove);
}

// function mergeSelectedNodes() {
//     moveArrowOfSelectedNodes(findMergeMove);
// }
function mergeSelectedNodes(event: MouseEvent) {
    if (event.detail > 1)
        return;
    moveArrowOfSelectedNodes(findMergeMove);
}

// multiDetachBtn.addEventListener('click', detachSelectedNode);
// multiMergeBtn.addEventListener('click', mergeSelectedNodes);
// multiLinkBtn.addEventListener('click', linkSelectedNodes);
multiNodeLevelSelect.addEventListener('change', writeLevelOfSelectedNodes);
multiNodeAlignRow.addEventListener('click', writeAlignOfSelectedNodes);
multiDecisionShapeSwitch.addEventListener('change', writeShapeOfSelectedNodes);
multiClassPickerList.addEventListener('click', writeClassOfSelectedNodes);
// multiNodeButtons.addEventListener('click', removeSelectedNodes);
// multiSwapBtn.addEventListener('click', swapSelectedNodes);
