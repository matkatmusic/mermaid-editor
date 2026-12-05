import { getEditorGraph } from '../../model/editor-graph.ts';
// import { getNodeNamePart, getParentQuestionId, showNameCheck } from '../../actions/edit/editor-rename.ts';
import { validateNodeName, validateSubgraphId } from '../../model/node-name.ts';
import type { NameCheck } from '../../model/node-name.ts';
import { state } from '../../app/state.ts';
import { nodeCopyIdBtn, nodeInspector, nodeNameCheck, nodeNameInput } from '../../app/dom.ts';

export function renderNameCheck(check: NameCheck) {
    const isError = 'error' in check;
    nodeNameCheck.textContent = isError ? check.error : `result: ${check.fullId}`;
    nodeNameCheck.classList.toggle('error', isError);
    nodeCopyIdBtn.hidden = isError;
    nodeCopyIdBtn.dataset.fullId = isError ? '' : check.fullId;
}

export function isNodeNameBoxInvalid() {
    if (nodeInspector.hidden)
        return false;
    const graph = getEditorGraph();
    if (state.selectedSubgraphId)
        return 'error' in validateSubgraphId(graph, state.selectedSubgraphId, nodeNameInput.value);
    const node = graph.nodes.get(state.selectedEditorNodeId ?? '');
    if (!node)
        return false;
    return 'error' in validateNodeName(graph, node, nodeNameInput.value);
}

// The coding standard for node names is capitals and underscores, so the box forces it while the user types.
export function normalizeNodeNameFormat() {
    // A subgraph id keeps its letter case, and a space in it is refused.
    if (state.selectedSubgraphId)
        return;
    const { selectionStart, selectionEnd } = nodeNameInput;
    nodeNameInput.value = nodeNameInput.value.toUpperCase().replace(/ /g, '_');
    nodeNameInput.setSelectionRange(selectionStart, selectionEnd);
}

export function registerNodeNameFormatListener() {
    nodeNameInput.addEventListener('input', normalizeNodeNameFormat);
}
