import type { EditorGraph } from '../../model/editor-types.ts';
import { validateSubgraphId, getSubgraphNamePart } from '../../model/node-name.ts';
import { destinationRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorDismissBtn, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeKindRow, nodeLevelRow, nodeNameInput, nodeNotesRow, nodeTextInput } from '../../app/dom.ts';
import type { Subgraph } from '../../model/subgraph.ts';
// import { decodeLabelLineBreaks, decodeLabelQuotes } from '../../model/editor-parse.ts';
import { getNodeTextFieldText } from '../../model/block-text.ts';
import { renderClassPicker } from './node-inspector-class.ts';
import { renderNameCheck } from './node-inspector-name-check.ts';
import { updateNodeInspectorPosition } from './node-inspector-focus.ts';
import { applyInspectorExtraHeight } from './inspector-resize.ts';

// A subgraph has only a name (its id) and a text (its title).
// function renderSubgraphInspector(subgraph: Subgraph) {
function hideSubgraphInspectorRows() {
    nodeKindRow.hidden = true;
    nodeNotesRow.hidden = true;
    nodeLevelRow.hidden = true;
    destinationRow.hidden = true;
    // walkBackBtn.hidden = true;
    nodeInspectorActions.hidden = true;
    nodeInspectorRemovalPreview.hidden = true;
}

function setSubgraphInspectorFields(subgraph: Subgraph, graph: EditorGraph) {
    nodeInspectorTitle.textContent = 'Subgraph';
    nodeInspectorDismissBtn.textContent = 'Close';
    // nodeNameInput.value = subgraph.id;
    // showNameCheck({ fullId: subgraph.id });
    nodeNameInput.value = getSubgraphNamePart(subgraph.id);
    renderNameCheck(validateSubgraphId(graph, subgraph.id, nodeNameInput.value));
    // nodeTextInput.value = decodeLabelLineBreaks(decodeLabelQuotes(subgraph.label));
    nodeTextInput.value = getNodeTextFieldText(subgraph.label);
    nodeTextInput.style.textAlign = '';
}

export function renderSubgraphInspector(subgraph: Subgraph, graph: EditorGraph) {
    nodeInspector.hidden = false;
    hideSubgraphInspectorRows();
    // nodeClassRow.hidden = true;
    nodeClassRow.hidden = false;
    renderClassPicker(subgraph);
    nodeInspectorControls.hidden = false;
    setSubgraphInspectorFields(subgraph, graph);
    applyInspectorExtraHeight();
    updateNodeInspectorPosition();
}
