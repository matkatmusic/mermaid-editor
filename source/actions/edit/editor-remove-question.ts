import { state } from '../../app/state.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { appendInlineDecl, buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildQuestionRemovedSource } from '../../model/source-edit.ts';
// import { applyEditorSource, executeEditorAction, selectEditorNode, renderRemovalPreview } from './editor-actions.ts';
import { executeEditorAction, selectEditorNode, renderRemovalPreview } from './editor-actions.ts';
import { applyRemovalAndSelectNeighbor } from './editor-remove-select.ts';
import { nodeActions } from '../../app/dom.ts';

export function removeQuestion() {
  if (!state.selectedEditorNodeId)
    return;
  const graph = getEditorGraph();
  const questionId = state.selectedEditorNodeId;
  const choices: string[] = [];
  for (const edge of graph.edges) {
    if (edge.from === questionId)
      choices.push(edge.to);
  }
  state.pendingRemoval = { questionId, choices, index: 0 };
  const hasNoChoices = !choices.length;
  if (hasNoChoices) {
    applyQuestionRemoval();
    return;
  }
  nodeActions.classList.add('removing');
  renderRemovalPreview();
}

export function moveRemovalPreview() {
  if (!state.pendingRemoval)
    return;
  state.pendingRemoval.index = (state.pendingRemoval.index + 1) % state.pendingRemoval.choices.length;
  renderRemovalPreview();
}

export function clearQuestionRemoval() {
  selectEditorNode(null);
}

export function applyQuestionRemoval() {
  if (!state.pendingRemoval)
    return;
  const { questionId, choices, index } = state.pendingRemoval;
  const graph = getEditorGraph();
  if (!choices.length)
    // Clear selection before committing so the saved metadata doesn't point at the node this removes.
    selectEditorNode(null);
  const newSource = buildQuestionRemovedSource(graph, questionId, choices, index);
  function applyRemovedQuestionSource() {
    // return applyEditorSource(newSource);
    return applyRemovalAndSelectNeighbor(newSource, questionId, choices[index]);
  }
  executeEditorAction(applyRemovedQuestionSource);
}
