// import { codeBox, inspectorNotice, nodeInspector, nodeNameCheck, nodeNameInput } from '../../app/dom.ts';
import { codeBox, nodeNameInput } from '../../app/dom.ts';
// import { buildPropsLine, parsePropsLine } from '../../model/node-props.ts';
// import type { EditorGraph, EditorNode, EditorNodeKind } from '../../model/editor-types.ts';
import { phonePath, state } from '../../app/state.ts';
import { applyEditorSource, appendEditorAction } from './editor-actions.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { buildRenamePlan, buildRenamedSource, checkNodeName, getNodeNamePart } from '../../model/node-name.ts';
// import { buildRenamePlan, buildRenamedSource, checkNodeName, checkSubgraphId, getNodeNamePart } from '../../model/node-name.ts';
import { buildRenamePlan, buildRenamedSource, checkNodeName, checkSubgraphId, getNodeNamePart, getSubgraphNamePart } from '../../model/node-name.ts';
// import { buildSubgraphRenamedSource, findSubgraph } from '../../model/subgraph.ts';
import { buildSubgraphPrefixedSource, buildSubgraphRenamedSource, findSubgraph, findSubgraphPrefixRenames } from '../../model/subgraph.ts';
// import { isNodeNameBoxInvalid, showInspectorNotice, showNameCheck } from '../../views/inspector/node-inspector.ts';
import { isNodeNameBoxInvalid, renderNodeInspector, showInspectorNotice, showNameCheck } from '../../views/inspector/node-inspector.ts';
import { render } from '../../views/main-diagram/render.ts';

function renameStateIds(renames: Map<string, string>) {
  const rename = (id: string | null) => (id === null ? null : renames.get(id) ?? id);
  for (let i = 0; i < phonePath.length; i++)
    phonePath[i] = rename(phonePath[i])!;
  state.selectedEditorNodeId = rename(state.selectedEditorNodeId);
  state.phoneStartNodeId = rename(state.phoneStartNodeId);
  state.phoneClickedNodeId = rename(state.phoneClickedNodeId);
  state.phoneFocusNodeId = rename(state.phoneFocusNodeId);
  state.phonePreviewChoiceId = rename(state.phonePreviewChoiceId);
  state.currentDecisionId = rename(state.currentDecisionId);
  state.selectedSubgraphId = rename(state.selectedSubgraphId);
  const view = state.filteredRouteView;
  if (view) {
    view.clickedIds = view.clickedIds.map((id) => rename(id)!);
    view.clickHistory = view.clickHistory.map((ids) => ids.map((id) => rename(id)!));
    view.decisionDigits = Object.fromEntries(Object.entries(view.decisionDigits).map(([id, digit]) => [rename(id)!, digit]));
  }
}

// Part of every save: a subgraph id with no SG_ prefix gets it before the text is written.
export async function addSubgraphPrefixesToSaveText() {
    const oldSource = codeBox.value;
    const renames = findSubgraphPrefixRenames(oldSource.split('\n'));
    if (renames.size === 0)
        return;
    renameStateIds(renames);
    codeBox.value = buildSubgraphPrefixedSource(oldSource, renames);
    // The prefix is part of the edit that this save writes, so it is no undo step of its own.
    if (state.editorHistory[state.editorHistoryIndex] === oldSource)
        state.editorHistory[state.editorHistoryIndex] = codeBox.value;
    // Before the draw ends, so that the Class list can not write the old id.
    renderNodeInspector();
    await render();
}

// Live check on every key stroke.
export function checkTypedNodeName() {
  if (state.selectedSubgraphId) {
    showNameCheck(checkSubgraphId(getEditorGraph(), state.selectedSubgraphId, nodeNameInput.value));
    return;
  }
  const node = getEditorGraph().nodes.get(state.selectedEditorNodeId ?? '');
  if (!node)
    return;
  showNameCheck(checkNodeName(getEditorGraph(), node, nodeNameInput.value));
}

// A click, Cmd-click or arrow key may not move the selection away from a bad Node Name; the pop-up says why.
export function refuseMoveWhileNodeNameIsInvalid() {
  if (!isNodeNameBoxInvalid())
    return false;
  // inspectorNotice.textContent = 'Fix the bad Node Name first.';
  // inspectorNotice.hidden = false;
  // clearTimeout(hideNoticeTimer);
  // hideNoticeTimer = setTimeout(hideInspectorNotice, 4000);
  showInspectorNotice('Fix the bad Node Name first.');
  return true;
}

// Blur, Enter or Tab: a valid name renames the node; an invalid name puts the old name back and keeps the error.
function commitSubgraphId(oldId: string, name: string) {
    const check = checkSubgraphId(getEditorGraph(), oldId, name);
    if ('error' in check) {
        const isStillSelected = state.selectedSubgraphId === oldId;
        if (isStillSelected) {
            // nodeNameInput.value = oldId;
            nodeNameInput.value = getSubgraphNamePart(oldId);
            showNameCheck(check);
        }
        return;
    }
    const newId = check.fullId;
    if (newId === oldId)
        return;
    async function applySubgraphRename() {
        const graph = getEditorGraph();
        // An earlier commit (for example Enter, then the change event) already renamed this subgraph.
        if (!findSubgraph(graph.lines, oldId))
            return;
        // if (state.selectedSubgraphId === oldId)
        //     state.selectedSubgraphId = newId;
        renameStateIds(new Map([[oldId, newId]]));
        // await applyEditorSource(buildSubgraphRenamedSource(graph, oldId, newId));
        // // An unchanged name only adds the prefix, so the box keeps its title.
        // const isPrefixOnly = name === getSubgraphNamePart(oldId);
        // if (isPrefixOnly) {
        //     await applyEditorSource(buildSubgraphPrefixedSource(graph.lines.join('\n'), new Map([[oldId, newId]])));
        //     return;
        // }
        await applyEditorSource(buildSubgraphRenamedSource(graph, oldId, newId));
    }
    appendEditorAction(applySubgraphRename);
}

// export function commitNodeName(oldId = state.selectedEditorNodeId, name = nodeNameInput.value) {
export function commitNodeName(oldId = state.selectedEditorNodeId ?? state.selectedSubgraphId, name = nodeNameInput.value) {
  if (!oldId)
    return;
  const graph = getEditorGraph();
  if (findSubgraph(graph.lines, oldId)) {
    commitSubgraphId(oldId, name);
    return;
  }
  const node = graph.nodes.get(oldId);
  if (!node)
    return;
  const check = checkNodeName(graph, node, name);
  if ('error' in check) {
    const isStillSelected = state.selectedEditorNodeId === oldId;
    if (isStillSelected) {
      nodeNameInput.value = getNodeNamePart(graph, node);
      showNameCheck(check);
    }
    return;
  }
  renameNodeIdentifier(oldId, check.fullId);
}

export function renameNodeIdentifier(oldId: string | null, newId: string) {
  if (!oldId)
    return;
  async function applyRename() {
    const graph = getEditorGraph();
    // An earlier commit (for example Enter, then the change event) already renamed this node.
    if (!graph.nodes.has(oldId!))
      return;
    const plan = buildRenamePlan(graph, oldId!, newId);
    if ('error' in plan) {
      const isStillSelected = state.selectedEditorNodeId === oldId;
      if (isStillSelected) {
        nodeNameInput.value = getNodeNamePart(graph, graph.nodes.get(oldId!)!);
        showNameCheck({ error: `error: ${plan.error}` });
      }
      return;
    }
    if (plan.renames.size === 0)
      return;
    renameStateIds(plan.renames);
    await applyEditorSource(buildRenamedSource(codeBox.value, plan.renames));
  }
  appendEditorAction(applyRename);
}
