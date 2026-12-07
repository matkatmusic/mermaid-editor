import { destinationSelect, nodeInspectorActions } from '../../app/dom.ts';
import { selectEditorNode, setEditorActionPromise } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import { getNewDecisionDestination, getNewStaticDestination, getState } from '../../app/state.ts';
import { addBlockAfter, addChoice, addQuestionAfter } from './editorAdd.ts';
import { insertDecisionBefore, insertStaticBefore } from './editorInsertBefore.ts';
import { removeBlock, removeChoice, removeChoices, removeNodesAndDisconnectChild } from './editorRemove.ts';
import { applyQuestionRemoval, clearQuestionRemoval, moveRemovalPreview, removeQuestion } from './editorRemoveQuestion.ts';
import { applyEditorRedo, applyEditorUndo } from './editorHistory.ts';
import { applyDestination, applyDestinationSelection } from './editorCommit.ts';
import { addChoiceOnDecision } from './editorAddChoiceOnDecision.ts';
import { insertDecisionAfterNode } from './editorInsertDecisionAfter.ts';
import { insertStaticAfterNode } from './editorInsertStaticAfter.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';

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
    const NEW_STATIC_DESTINATION = getNewStaticDestination();
    applyDestination(NEW_STATIC_DESTINATION);
}
function insertStaticAfterSelectedNode() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    setEditorActionPromise(insertStaticAfterNode(state.selectedEditorNodeId, getEditorGraph()));
}
function insertDecisionAfterSelectedNode() {
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    setEditorActionPromise(insertDecisionAfterNode(state.selectedEditorNodeId, getEditorGraph()));
}
// applyDestination replaces the destination; a filtered route view keeps the end point, so the decision goes into the arrow.
function addDecisionAfterSelectedNode() {
    // if (state.pathView) {
    const state = getState();
    const isEditLimitedByView = isViewLimitingEdits(state.filteredRouteView);
    if (isEditLimitedByView) {
        insertDecisionAfterSelectedNode();
        return;
    }
    const NEW_DECISION_DESTINATION = getNewDecisionDestination();
    applyDestination(NEW_DECISION_DESTINATION);
}
function removeSelectedQuestionOrBlock() {
    const state = getState();
    const kind = getEditorGraph().nodes.get(state.selectedEditorNodeId ?? '')?.kind;
    if (kind === 'question')
        removeQuestion();
    else if (kind === 'block')
        removeBlock();
    // else if (kind === 'choice')
    //   removeChoice();
}
function removeSelectedNodeAndDisconnectChild() {
    const state = getState();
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
function main() {
    attachInspectorActionListeners();
}
if (import.meta.main) {
    main();
}
