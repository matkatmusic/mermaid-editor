import { codeBox, nodeNameInput } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyEditorSource, appendEditorAction } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { validateNodeName, validateSubgraphId, getNodeNamePart } from '../../model/nodeName.ts';
import type { NameCheck } from '../../model/nodeName.ts';
import type { EditorGraph, EditorNode } from '../../model/editorTypes.ts';
import { buildRenamePlan, buildRenamedSource } from '../../model/nodeRenamePlan.ts';
import { findSubgraph } from '../../model/subgraph.ts';
import { isNodeNameBoxInvalid, renderNameCheck } from '../../views/inspector/nodeInspectorNameCheck.ts';
import { renderInspectorNotice } from '../../views/inspector/nodeInspectorNotice.ts';
import { renameStateIds } from './editorRenameStateIds.ts';
import { renameSubgraphId } from './editorSubgraphRename.ts';

// Live check on every key stroke.
export function validateTypedNodeName() {
    const state = getState();
    if (state.selectedSubgraphId) {
        renderNameCheck(validateSubgraphId(getEditorGraph(), state.selectedSubgraphId, nodeNameInput.value));
        return;
    }
    const node = getEditorGraph().nodes.get(state.selectedEditorNodeId ?? '');
    if (!node)
        return;
    renderNameCheck(validateNodeName(getEditorGraph(), node, nodeNameInput.value));
}

// A bad Node Name blocks clicks and arrow keys from moving the selection.
export function blockMoveWhileNodeNameIsInvalid() {
    const isNameBoxInvalid = isNodeNameBoxInvalid();
    if (!isNameBoxInvalid)
        return false;
    // inspectorNotice.textContent = 'Fix the bad Node Name first.';
    // inspectorNotice.hidden = false;
    // clearTimeout(hideNoticeTimer);
    // hideNoticeTimer = setTimeout(hideInspectorNotice, 4000);
    renderInspectorNotice('Fix the bad Node Name first.');
    return true;
}

// export function commitNodeName(oldId = state.selectedEditorNodeId, name = nodeNameInput.value) {
// export function renameNodeOrSubgraphToTypedName(oldId = state.selectedEditorNodeId ?? state.selectedSubgraphId, name = nodeNameInput.value) {
export function renameNodeOrSubgraphToTypedName(oldId = getState().selectedEditorNodeId ?? getState().selectedSubgraphId, name = nodeNameInput.value) {
    if (!oldId)
        return;
    const graph = getEditorGraph();
    const isSubgraph = Boolean(findSubgraph(graph.lines, oldId));
    if (isSubgraph) {
        renameSubgraphId(oldId, name);
        return;
    }
    renameNodeFromTypedName(graph, oldId, name);
}

function renameNodeFromTypedName(graph: EditorGraph, oldId: string, name: string) {
    const node = graph.nodes.get(oldId);
    if (!node)
        return;
    const check = validateNodeName(graph, node, name);
    if ('error' in check) {
        resetNodeNameBoxIfStillSelected(graph, node, oldId, check);
        return;
    }
    renameNodeIdentifier(oldId, check.fullId);
}

function resetNodeNameBoxIfStillSelected(graph: EditorGraph, node: EditorNode, oldId: string, check: NameCheck) {
    const state = getState();
    const isStillSelected = state.selectedEditorNodeId === oldId;
    if (isStillSelected) {
        nodeNameInput.value = getNodeNamePart(graph, node);
        renderNameCheck(check);
    }
}

export function renameNodeIdentifier(oldId: string | null, newId: string) {
    if (!oldId)
        return;
    appendEditorAction(applyNodeRename.bind(null, oldId, newId));
}

async function applyNodeRename(oldId: string, newId: string) {
    const graph = getEditorGraph();
    // An earlier commit (for example Enter, then the change event) already renamed this node.
    const isAlreadyRenamed = !graph.nodes.has(oldId);
    if (isAlreadyRenamed)
        return;
    const plan = buildRenamePlan(graph, oldId, newId);
    if ('error' in plan) {
        resetNodeNameBoxIfStillSelected(graph, graph.nodes.get(oldId)!, oldId, { error: `error: ${plan.error}` });
        return;
    }
    if (plan.renames.size === 0)
        return;
    renameStateIds(plan.renames);
    await applyEditorSource(buildRenamedSource(codeBox.value, plan.renames));
}
