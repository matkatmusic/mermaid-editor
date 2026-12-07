// import { codeBox, multiClassPickerList, multiDecisionShapeSwitch, multiLinkBtn, multiNodeAlignRow, multiNodeButtons, multiNodeLevelSelect, multiSwapBtn } from '../../app/dom.ts';
import { multiClassPickerList, multiDecisionShapeSwitch, multiNodeAlignRow, multiNodeLevelSelect } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import type { Alignment, Justification } from '../../model/nodeAlign.ts';
import { setNodeClass } from './classDefs.ts';
// import { multiDetachBtn } from '../../app/dom.ts';
// import { multiDetachBtn, multiMergeBtn } from '../../app/dom.ts';
import { appendEditorAction } from './editorActions.ts';
import { updateDecisionShape, updateNodeLevel } from './editorCommit.ts';
import { applyNodeEditsAsOneStep } from './editorMultiNodeApply.ts';
import { setNodeAlignment, setNodeJustification } from './editorNodeAlign.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from './editorRemove.ts';

function writeLevelOfSelectedNodes() {
    const choice = multiNodeLevelSelect.value;
    function updateLevelOfNode(id: string) {
        updateNodeLevel(id, choice);
    }
    applyNodeEditsAsOneStep(updateLevelOfNode);
}

function writeJustificationOfSelectedNodes(justification: string) {
    function setJustificationOfNode(id: string) {
        setNodeJustification(id, justification as Justification);
    }
    applyNodeEditsAsOneStep(setJustificationOfNode);
}

function writeAlignmentOfSelectedNodes(alignment: string) {
    function setAlignmentOfNode(id: string) {
        setNodeAlignment(id, alignment as Alignment);
    }
    applyNodeEditsAsOneStep(setAlignmentOfNode);
}

function writeAlignOfSelectedNodes(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest('button');
    if (!button)
        return;
    const { justification, alignment } = button.dataset;
    if (justification)
        writeJustificationOfSelectedNodes(justification);
    if (alignment)
        writeAlignmentOfSelectedNodes(alignment);
}

function writeShapeOfSelectedNodes() {
    const isHexagon = !multiDecisionShapeSwitch.checked;
    const graph = getEditorGraph();
    // A decision that already has the shape stays: the single-node edit would remove its stored size.
    function updateShapeOfNode(id: string) {
        const nodeShapeIsHexagon = graph.nodes.get(id)!.isHexagon;
        const hasOtherShape = nodeShapeIsHexagon !== isHexagon;
        if (hasOtherShape)
            updateDecisionShape(id, isHexagon);
    }
    applyNodeEditsAsOneStep(updateShapeOfNode);
}

function writeClassOfSelectedNodes(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button.class-picker-row');
    if (!button)
        return;
    multiClassPickerList.hidden = true;
    // The "(none)" row has no class name.
    const className = button.dataset.className ?? null;
    function appendClassEditOfNode(id: string) {
        function setClassOfNode() {
            return setNodeClass(id, className);
        }
        appendEditorAction(setClassOfNode);
    }
    applyNodeEditsAsOneStep(appendClassEditOfNode);
}

function removeSelectedNodes(event: MouseEvent) {
    const state = getState();
    const action = (event.target as HTMLElement).closest('button')?.dataset.action;
    if (action === 'remove')
        removeNodesAndConnectParentsToChild([...state.multiSelectedNodeIds]);
    else if (action === 'remove-disconnect-child')
        removeNodesAndDisconnectChild([...state.multiSelectedNodeIds]);
}

export function registerMultiNodeEvents() {
    // multiDetachBtn.addEventListener('click', detachSelectedNode);
    // multiMergeBtn.addEventListener('click', mergeSelectedNodes);
    // multiLinkBtn.addEventListener('click', linkSelectedNodes);
    multiNodeLevelSelect.addEventListener('change', writeLevelOfSelectedNodes);
    multiNodeAlignRow.addEventListener('click', writeAlignOfSelectedNodes);
    multiDecisionShapeSwitch.addEventListener('change', writeShapeOfSelectedNodes);
    multiClassPickerList.addEventListener('click', writeClassOfSelectedNodes);
    // multiNodeButtons.addEventListener('click', removeSelectedNodes);
    // multiSwapBtn.addEventListener('click', swapSelectedNodes);
}
