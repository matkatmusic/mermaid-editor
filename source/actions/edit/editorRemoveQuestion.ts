// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
// import type { EditorGraph } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { appendInlineDecl, buildSourceWithLinesReplaced } from '../../model/source-edit.ts';
import { buildQuestionRemovedSource } from '../../model/sourceEditRemoveQuestion.ts';
// import { applyEditorSource, executeEditorAction, selectEditorNode, renderRemovalPreview } from './editor-actions.ts';
import { executeEditorAction, selectEditorNode, renderRemovalPreview } from './editorActions.ts';
import { applyRemovalAndSelectNeighbor } from './editorRemoveSelect.ts';
import { nodeActions } from '../../app/dom.ts';

function getQuestionChoiceIds(graph: ReturnType<typeof getEditorGraph>, questionId: string): string[] {
    const choices: string[] = [];
    for (const edge of graph.edges) {
        if (edge.from === questionId)
            choices.push(edge.to);
    }
    return choices;
}

export function removeQuestion() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const questionId = state.selectedEditorNodeId;
    const choices = getQuestionChoiceIds(getEditorGraph(), questionId);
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
    const state = getState();
    if (!state.pendingRemoval)
        return;
    state.pendingRemoval.index = (state.pendingRemoval.index + 1) % state.pendingRemoval.choices.length;
    renderRemovalPreview();
}

export function clearQuestionRemoval() {
    selectEditorNode(null);
}

export function applyQuestionRemoval() {
    const state = getState();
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
