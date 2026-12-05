// import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
// import { CHOICE_REMOVAL_REFUSAL, INSPECTOR_TITLES } from '../../model/editor-types.ts';
import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { getNodeNamePart, getParentQuestionId } from '../../model/node-name.ts';
// import { decisionShapeRow, decisionShapeSwitch, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameInput, nodeParentLabel, destinationRow, destinationSelect, nodeAlignRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorDismissBtn, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeNotesInput, nodeNotesRow, nodeTextInput, walkBackBtn } from '../../app/dom.ts';
import { decisionShapeRow, decisionShapeSwitch, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameInput, nodeParentLabel, nodeAlignRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeNotesInput, nodeNotesRow, nodeTextInput, walkBackBtn, nodeLevelRow, nodeLevelSelect } from '../../app/dom.ts';
// import { nodeKindRow } from '../../app/dom.ts';
import { nodeKindRow } from '../../app/dom.ts';
import { renderMultiNodeInspector } from './multi-node-inspector.ts';
import { findSubgraph } from '../../model/subgraph.ts';
import { state } from '../../app/state.ts';
import { decodeLabelLineBreaks } from '../../model/editor-label-text.ts';
import { getNodeTextFieldText } from '../../model/block-text.ts';
import { renderClassPicker } from './node-inspector-class.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { findClassDef, findClassOfNode } from '../../model/class-lookup.ts';
import { clearInspectorFocus, updateNodeInspectorPosition } from './node-inspector-focus.ts';
import { applyInspectorExtraHeight } from './inspector-resize.ts';
import { initDestinationInputFromSelection } from './destination-picker.ts';
import { renderNameCheck } from './node-inspector-name-check.ts';
import { renderSubgraphInspector } from './node-inspector-subgraph.ts';
import { renderNodeDestination } from './node-inspector-destination.ts';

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

function renderNodeKindFields(node: EditorNode) {
    nodeKindRow.hidden = false;
    nodeInspectorTitle.textContent = INSPECTOR_TITLES[node.kind];
    // nodeTextInput.value = decodeLabelLineBreaks(decodeLabelQuotes(node.label));
    nodeTextInput.value = getNodeTextFieldText(node.label);
    nodeKindStaticBox.checked = node.kind === 'block';
    nodeKindQuestionBox.checked = node.kind === 'question';
    nodeKindChoiceBox.checked = node.kind === 'choice';
    decisionShapeRow.hidden = node.kind !== 'question';
    decisionShapeSwitch.checked = !node.isHexagon;
}

function renderNodeNameFields(graph: EditorGraph, node: EditorNode) {
    const parentId = getParentQuestionId(graph, node.id);
    const parentText = parentId === undefined ? 'parent: none' : `- parent: ${parentId}`;
    nodeParentLabel.textContent = node.kind === 'choice' ? parentText : '';
    nodeNameInput.value = getNodeNamePart(graph, node);
    renderNameCheck({ fullId: node.id });
    nodeNotesInput.value = decodeLabelLineBreaks(node.note);
}

function renderNodeAlignFields(graph: EditorGraph, node: EditorNode) {
    const nodeAlign = getNodeAlign(graph.lines, node.id);
    nodeTextInput.style.textAlign = nodeAlign.justification;
    for (const button of nodeAlignRow.querySelectorAll('button')) {
        const isJustificationPressed = button.dataset.justification === nodeAlign.justification;
        const isAlignmentPressed = button.dataset.alignment === nodeAlign.alignment;
        button.setAttribute('aria-pressed', String(isJustificationPressed || isAlignmentPressed));
    }
}

function renderNodeRowVisibility(graph: EditorGraph, node: EditorNode, previewing: boolean) {
    // Retired Category/Color inputs; a class picker (any node kind) replaces them below.
    // nodeTypeRow.hidden = previewing || node.kind !== 'block';
    // nodeTypeColorRow.hidden = previewing;
    // nodeTypeInput.value = node.kind === 'block' ? nodeType : '';
    // nodeTypeColorInput.value = colorForNode(node);
    nodeClassRow.hidden = previewing;
    nodeLevelRow.hidden = previewing;
    nodeLevelSelect.value = String(node.level ?? '');
    const source = graph.lines.join('\n');
    nodeLevelSelect.disabled = !!findClassDef(source, findClassOfNode(source, node.id) ?? '')?.isLevelsOff;
    nodeAlignRow.hidden = previewing;
    nodeNotesRow.hidden = previewing;
    if (!previewing)
        renderClassPicker(node);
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
