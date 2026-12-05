import { destinationSelect, nodeInspectorActions } from '../../app/dom.ts';
import { selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import { addBlockAfter, addChoice, addQuestionAfter } from './editor-add.ts';
import { insertDecisionBefore, insertStaticBefore } from './editor-insert-before.ts';
import { removeBlock, removeChoice, removeChoices, removeNodesAndDisconnectChild } from './editor-remove.ts';
import { applyQuestionRemoval, clearQuestionRemoval, moveRemovalPreview, removeQuestion } from './editor-remove-question.ts';
import { applyEditorRedo, applyEditorUndo } from './editor-history.ts';
import { applyDestination, applyDestinationSelection } from './editor-commit.ts';
import { addChoiceOnDecision } from './editor-add-choice-on-decision.ts';
import { insertDecisionAfterNode } from './editor-insert-decision-after.ts';
import { insertStaticAfterNode } from './editor-insert-static-after.ts';
import { isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';

function clearEditorSelection() {
    selectEditorNode(null);
}
function getInspectorButtonClickHandlers(): Array<[string, (event: MouseEvent) => void]> {
    return [
        ['addQuestionAfterBtn', addQuestionAfter],
        ['addBlockAfterBtn', addBlockAfter],
        ['removeQuestionBtn', removeQuestion],
        ['removeBlockBtn', removeBlock],
        ['addChoiceBtn', addChoice],
        // ['removeChoiceBtn', removeChoice],
        ['nextRemovalPathBtn', moveRemovalPreview],
        ['confirmRemoveQuestionBtn', applyQuestionRemoval],
        ['cancelRemoveQuestionBtn', clearQuestionRemoval],
        ['editorUndoBtn', applyEditorUndo],
        ['editorRedoBtn', applyEditorRedo],
        ['nodeInspectorDismissBtn', clearEditorSelection],
    ];
}
function dispatchInspectorAction(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
    executeInspectorAction(button?.dataset.action);
}
function applyNewStaticDestinationAfterSelectedNode() {
    applyDestination(NEW_STATIC_DESTINATION);
}
function insertStaticAfterSelectedNode() {
    if (!state.selectedEditorNodeId)
        return;
    setEditorActionPromise(insertStaticAfterNode(state.selectedEditorNodeId, getEditorGraph()));
}
function insertDecisionAfterSelectedNode() {
    if (!state.selectedEditorNodeId)
        return;
    setEditorActionPromise(insertDecisionAfterNode(state.selectedEditorNodeId, getEditorGraph()));
}
// applyDestination replaces the destination; a filtered route view keeps the end point, so the decision goes into the arrow.
function addDecisionAfterSelectedNode() {
    // if (state.pathView) {
    const isEditLimitedByView = isViewLimitingEdits(state.filteredRouteView);
    if (isEditLimitedByView) {
        insertDecisionAfterSelectedNode();
        return;
    }
    applyDestination(NEW_DECISION_DESTINATION);
}
function removeSelectedQuestionOrBlock() {
    const kind = getEditorGraph().nodes.get(state.selectedEditorNodeId ?? '')?.kind;
    if (kind === 'question')
        removeQuestion();
    else if (kind === 'block')
        removeBlock();
    // else if (kind === 'choice')
    //   removeChoice();
}
function removeSelectedNodeAndDisconnectChild() {
    removeNodesAndDisconnectChild([state.selectedEditorNodeId!]);
}
function getInspectorActionHandlers(): Map<string, () => void> {
    return new Map<string, () => void>([
        ['add-static-after', applyNewStaticDestinationAfterSelectedNode],
        ['insert-static-after', insertStaticAfterSelectedNode],
        ['insert-decision-after', insertDecisionAfterSelectedNode],
        ['add-decision-after', addDecisionAfterSelectedNode],
        ['add-choice', addChoiceOnDecision],
        ['remove', removeSelectedQuestionOrBlock],
        ['remove-disconnect-child', removeSelectedNodeAndDisconnectChild],
        ['remove-choice', removeChoice],
        ['remove-choices', removeChoices],
        ['insert-static-before', insertStaticBefore],
        ['insert-decision-before', insertDecisionBefore],
    ]);
}
// The right-click menu runs the same actions on the selected block.
export function executeInspectorAction(action: string | undefined) {
    const handler = getInspectorActionHandlers().get(action ?? '');
    if (handler)
        handler();
}
function attachInspectorActionListeners() {
    for (const [buttonId, handler] of getInspectorButtonClickHandlers()) {
        const button = document.getElementById(buttonId)!;
        button.addEventListener('click', handler);
    }
    destinationSelect.addEventListener('change', applyDestinationSelection);
    nodeInspectorActions.addEventListener('click', dispatchInspectorAction);
}
attachInspectorActionListeners();
