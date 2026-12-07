/* eslint-disable check-file/filename-naming-convention -- many files import node-inspector.ts by this name, and a rename would edit files outside this job */
// import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
// import { CHOICE_REMOVAL_REFUSAL, INSPECTOR_TITLES } from '../../model/editor-types.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { decisionShapeRow, decisionShapeSwitch, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameInput, nodeParentLabel, destinationRow, destinationSelect, nodeAlignRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorDismissBtn, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeNotesInput, nodeNotesRow, nodeTextInput, walkBackBtn } from '../../app/dom.ts';
import { decisionShapeRow, nodeAlignRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorRemovalPreview, nodeNotesInput, nodeTextInput, walkBackBtn, nodeLevelSelect } from '../../app/dom.ts';
// import { nodeKindRow } from '../../app/dom.ts';
import { nodeKindRow } from '../../app/dom.ts';
import { renderMultiNodeInspector } from './multiNodeInspector.ts';
import { findSubgraph } from '../../model/subgraph.ts';
import { state } from '../../app/state.ts';
import { renderNodeAlignFields, renderNodeKindFields, renderNodeNameFields, renderNodeRowVisibility } from './nodeInspectorFields.ts';
import { clearInspectorFocus, updateNodeInspectorPosition } from './nodeInspectorFocus.ts';
import { applyInspectorExtraHeight } from './inspectorResize.ts';
import { initDestinationInputFromSelection } from './destinationPicker.ts';
import { renderSubgraphInspector } from './nodeInspectorSubgraph.ts';
import { renderNodeDestination } from './nodeInspectorDestination.ts';

export function renderNodeInspector() {
    // The header button never hides; only a single selected block with a block before it enables it.
    walkBackBtn.disabled = true;
    const graph = getEditorGraphIfValid();
    if (graph === undefined) {
        hideInspectorWithoutGraph();
        return;
    }
    renderInspectorForGraph(graph);
}

function getEditorGraphIfValid(): EditorGraph | undefined {
    try {
        return getEditorGraph();
    }
    catch {
        return undefined;
    }
}

function hideInspectorWithoutGraph() {
    nodeInspector.hidden = true;
    clearInspectorFocus();
}

function renderInspectorForGraph(graph: EditorGraph) {
    // renderMultiNodeInspector(isMultiSelection);
    renderMultiNodeInspector(graph);
    if (state.multiSelectedNodeIds.length >= 2) {
        renderMultiSelectionInspector();
        return;
    }
    if (state.selectedSubgraphId) {
        const subgraph = findSubgraph(graph.lines, state.selectedSubgraphId);
        if (subgraph) {
            // renderSubgraphInspector(subgraph);
            renderSubgraphInspector(subgraph, graph);
            return;
        }
    }
    renderSelectedNodeInspector(graph);
}

function renderMultiSelectionInspector() {
    nodeInspector.hidden = false;
    // The hidden rows under the panel give it the height of the single-node inspector.
    nodeKindRow.hidden = false;
    nodeAlignRow.hidden = false;
}

function renderSelectedNodeInspector(graph: EditorGraph) {
    const node = graph.nodes.get(state.selectedEditorNodeId ?? '');
    nodeInspector.hidden = !node;
    if (!node) {
        clearInspectorWithoutNode();
        return;
    }
    const previewing = !!state.pendingRemoval;
    renderNodeKindFields(node);
    renderNodeNameFields(graph, node);
    renderNodeAlignFields(graph, node);
    renderNodeRowVisibility(graph, node, previewing);
    renderNodeActionsPanel(graph, node, previewing);
}

function clearInspectorWithoutNode() {
    decisionShapeRow.hidden = true;
    nodeAlignRow.hidden = true;
    nodeTextInput.value = '';
    nodeNotesInput.value = '';
    nodeLevelSelect.value = '';
    clearInspectorFocus();
}

function renderNodeActionsPanel(graph: EditorGraph, node: EditorNode, previewing: boolean) {
    nodeInspectorRemovalPreview.hidden = !previewing;
    nodeInspectorActions.hidden = previewing;
    // walkBackBtn.hidden = previewing;
    nodeInspectorControls.hidden = previewing;
    if (previewing) {
        applyInspectorExtraHeight();
        updateNodeInspectorPosition();
        return;
    }
    renderEditableNodeActions(graph, node);
}

function isNodeEdgeTarget(graph: EditorGraph, nodeId: string): boolean {
    for (const edge of graph.edges) {
        const isEdgeToNode = edge.to === nodeId;
        if (isEdgeToNode)
            return true;
    }
    return false;
}

function renderEditableNodeActions(graph: EditorGraph, node: EditorNode) {
    walkBackBtn.disabled = !isNodeEdgeTarget(graph, node.id);
    nodeInspectorActions.replaceChildren();
    renderNodeDestination(node, graph);
    initDestinationInputFromSelection();
    applyInspectorExtraHeight();
    updateNodeInspectorPosition();
}
