// import { checkTypedNodeName, commitNodeName, isNodeNameBoxInvalid, refuseMoveWhileNodeNameIsInvalid } from './editor-rename.ts';
import { checkTypedNodeName, commitNodeName, refuseMoveWhileNodeNameIsInvalid } from './editor-rename.ts';
import { isNodeNameBoxInvalid } from '../../views/inspector/node-inspector.ts';
import { decisionShapeSwitch, destinationSelect, nodeAlignRow, nodeInspectorActions, nodeLevelSelect, nodeNameInput, nodeNotesInput, nodeTextInput, outputBox, walkBackBtn, walkBackChoices, walkBackDialog } from '../../app/dom.ts';
import { getNodeId, isPointInsideLabelText } from '../../views/main-diagram/render-helpers.ts';
// import { selectEditorNode } from './editor-actions.ts';
import { selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { setEditorActionPromise } from '../../model/editor-metadata.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import { addBlockAfter, addChoice, addQuestionAfter } from './editor-add.ts';
import { insertDecisionBefore, insertStaticBefore } from './editor-insert-before.ts';
// import { removeBlock, removeChoice, removeChoices } from './editor-remove.ts';
// import { removeBlock, removeChoice, removeChoices, removeNodesAndDisconnectChild } from './editor-remove.ts';
// import { removeBlock, removeChoices, removeNodesAndDisconnectChild } from './editor-remove.ts';
import { removeBlock, removeChoice, removeChoices, removeNodesAndDisconnectChild } from './editor-remove.ts';
import { applyQuestionRemoval, clearQuestionRemoval, moveRemovalPreview, removeQuestion } from './editor-remove-question.ts';
import { applyEditorRedo, applyEditorUndo } from './editor-history.ts';
import { applyDestination, applyDestinationSelection, updateDecisionShape, updateNodeLevel, updateNodeNote, updateNodeText } from './editor-commit.ts';
import { addChoiceOnDecision, insertDecisionAfterNode, insertStaticAfterNode } from './editor-insert-after.ts';
// import { getOneLineLabel } from '../../model/editor-parse.ts';
import { openWalkBackDialog } from '../../views/inspector/walk-back-dialog.ts';
import { setNodeAlignment, setNodeJustification } from './editor-node-align.ts';
import { resetNodeSize } from './editor-node-size.ts';
import type { Alignment, Justification } from '../../model/node-align.ts';
import { isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';
import { isNodeDrawn } from '../navigation/filtered-route-view.ts';

// The first click of a double click selects the node, the inspector grows and the diagram moves up to about 12 px.
// So "on the text" is decided at the first press, where the user aimed, not at the double click.
let firstPress: { nodeId: string; isOnText: boolean } | null = null;
function rememberFirstPress(event: MouseEvent) {
  if (event.detail !== 1)
    return;
  const nodeEl = (event.target as HTMLElement).closest('g.node');
  if (!nodeEl)
    return;
  firstPress = { nodeId: getNodeId(nodeEl), isOnText: isPointInsideLabelText(nodeEl, event.clientX, event.clientY) };
}
outputBox.addEventListener('mousedown', rememberFirstPress, true);
// A double click on the text opens the Node text editor; a double click on the block outside the text gives the block its automatic size.
function openNodeTextEditor(event: MouseEvent) {
  const nodeEl = (event.target as HTMLElement).closest('g.node');
  if (!nodeEl)
    return;
  if (refuseMoveWhileNodeNameIsInvalid())
    return;
  const isOnText = firstPress?.nodeId === getNodeId(nodeEl) ? firstPress.isOnText : isPointInsideLabelText(nodeEl, event.clientX, event.clientY);
  firstPress = null;
  if (!isOnText) {
    resetNodeSize(getNodeId(nodeEl));
    return;
  }
  selectEditorNode(getNodeId(nodeEl));
  nodeTextInput.focus();
  nodeTextInput.select();
}
outputBox.addEventListener('dblclick', openNodeTextEditor);

document.getElementById('addQuestionAfterBtn')!.addEventListener('click', addQuestionAfter);
document.getElementById('addBlockAfterBtn')!.addEventListener('click', addBlockAfter);
document.getElementById('removeQuestionBtn')!.addEventListener('click', removeQuestion);
document.getElementById('removeBlockBtn')!.addEventListener('click', removeBlock);
document.getElementById('addChoiceBtn')!.addEventListener('click', addChoice);
// document.getElementById('removeChoiceBtn')!.addEventListener('click', removeChoice);
document.getElementById('nextRemovalPathBtn')!.addEventListener('click', moveRemovalPreview);
document.getElementById('confirmRemoveQuestionBtn')!.addEventListener('click', applyQuestionRemoval);
document.getElementById('cancelRemoveQuestionBtn')!.addEventListener('click', clearQuestionRemoval);
document.getElementById('editorUndoBtn')!.addEventListener('click', applyEditorUndo);
document.getElementById('editorRedoBtn')!.addEventListener('click', applyEditorRedo);
function clearEditorSelection() {
  selectEditorNode(null);
}
document.getElementById('nodeInspectorDismissBtn')!.addEventListener('click', clearEditorSelection);
destinationSelect.addEventListener('change', applyDestinationSelection);
function dispatchInspectorAction(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  runInspectorAction(button?.dataset.action);
}
// The right-click menu runs the same actions on the selected block.
export function runInspectorAction(action: string | undefined) {
  if (action === 'add-static-after')
    applyDestination(NEW_STATIC_DESTINATION);
  else if (action === 'insert-static-after') {
    if (!state.selectedEditorNodeId)
      return;
    setEditorActionPromise(insertStaticAfterNode(state.selectedEditorNodeId, getEditorGraph()));
  }
  else if (action === 'insert-decision-after') {
    if (!state.selectedEditorNodeId)
      return;
    setEditorActionPromise(insertDecisionAfterNode(state.selectedEditorNodeId, getEditorGraph()));
  }
  // else if (action === 'add-decision-after')
  //   applyDestination(NEW_DECISION_DESTINATION);
  else if (action === 'add-decision-after') {
    // applyDestination replaces the destination; a filtered route view keeps the end point, so the decision goes into the arrow.
    // if (state.pathView) {
    if (isViewLimitingEdits(state.filteredRouteView)) {
      if (!state.selectedEditorNodeId)
        return;
      setEditorActionPromise(insertDecisionAfterNode(state.selectedEditorNodeId, getEditorGraph()));
    }
    else
      applyDestination(NEW_DECISION_DESTINATION);
  }
  else if (action === 'add-choice')
    addChoiceOnDecision();
  else if (action === 'remove') {
    const kind = getEditorGraph().nodes.get(state.selectedEditorNodeId ?? '')?.kind;
    if (kind === 'question')
      removeQuestion();
    else if (kind === 'block')
      removeBlock();
    // else if (kind === 'choice')
    //   removeChoice();
  }
  else if (action === 'remove-disconnect-child')
    removeNodesAndDisconnectChild([state.selectedEditorNodeId!]);
  else if (action === 'remove-choice')
    removeChoice();
  else if (action === 'remove-choices')
    removeChoices();
  else if (action === 'insert-static-before')
    insertStaticBefore();
  else if (action === 'insert-decision-before')
    insertDecisionBefore();
}
nodeInspectorActions.addEventListener('click', dispatchInspectorAction);
function walkBackFromSelectedNode() {
  const graph = getEditorGraph();
  // const parentIds = [...new Set(graph.edges.filter((edge) => edge.to === state.selectedEditorNodeId).map((edge) => edge.from))];
  const allParentIds = [...new Set(graph.edges.filter((edge) => edge.to === state.selectedEditorNodeId).map((edge) => edge.from))];
  // A view leaves some blocks out; Walk back skips them.
  const parentIds = allParentIds.filter(isNodeDrawn);
  if (!parentIds.length)
    return;
  const hasOneParent = parentIds.length === 1;
  if (hasOneParent) {
    selectEditorNode(parentIds[0]);
    return;
  }
  // const choiceButtons = parentIds.map((id) => {
  //   const button = document.createElement('button');
  //   button.type = 'button';
  //   button.className = 'phone-choice';
  //   button.dataset.nodeId = id;
  //   button.textContent = getOneLineLabel(graph.nodes.get(id)!.label);
  //   return button;
  // });
  // walkBackChoices.replaceChildren(...choiceButtons);
  // walkBackDialog.showModal();
  openWalkBackDialog(graph, parentIds);
}
walkBackBtn.addEventListener('click', walkBackFromSelectedNode);
function selectWalkBackChoice(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-node-id]');
  if (!button)
    return;
  walkBackDialog.close();
  selectEditorNode(button.dataset.nodeId!);
}
walkBackChoices.addEventListener('click', selectWalkBackChoice);
function writeNodeTextOnCommitKey(event: KeyboardEvent) {
  const isEnter = event.key === 'Enter';
  const isTab = event.key === 'Tab';
  const isCommitKey = isEnter || isTab;
  if (!isCommitKey)
    return;
  const isShiftEnter = isEnter && event.shiftKey;
  if (isShiftEnter)
    return;
  event.preventDefault();
  updateNodeText();
}
nodeTextInput.addEventListener('keydown', writeNodeTextOnCommitKey);
// Each opening character that surrounds selected text, with its closing character.
const CLOSING_CHARACTERS = new Map([['`', '`'], ["'", "'"], ['"', '"'], ['[', ']'], ['{', '}'], ['(', ')'], ['|', '|']]);
function wrapNodeTextSelection(event: InputEvent) {
  if (event.inputType !== 'insertText')
    return;
  const closingCharacter = CLOSING_CHARACTERS.get(event.data!);
  if (!closingCharacter)
    return;
  const start = nodeTextInput.selectionStart;
  const end = nodeTextInput.selectionEnd;
  if (start === end)
    return;
  event.preventDefault();
  // execCommand, unlike a write of the value, keeps the undo of the text box.
  document.execCommand('insertText', false, event.data + nodeTextInput.value.slice(start, end) + closingCharacter);
  nodeTextInput.setSelectionRange(start + 1, end + 1);
}
nodeTextInput.addEventListener('beforeinput', wrapNodeTextSelection);
let isPointerPressed = false;
function markPointerPressed() {
  isPointerPressed = true;
}
function clearPointerPressed() {
  isPointerPressed = false;
}
document.addEventListener('pointerdown', markPointerPressed, true);
document.addEventListener('pointerup', clearPointerPressed, true);
// Click-away writes the text but skips the move-on step.
function writeNodeTextOnChange() {
  state.advanceAfterDecisionText = null;
  state.focusDestinationAfterTextId = null;
  // const id = state.selectedEditorNodeId;
  const id = state.selectedEditorNodeId ?? state.selectedSubgraphId;
  // const text = nodeTextInput.value.trim();
  // The text goes into the file as typed, with the spaces at its two ends.
  const text = nodeTextInput.value;
  if (!isPointerPressed) {
    updateNodeText(id, text);
    return;
  }
  function writeNodeTextLater() {
    updateNodeText(id, text);
  }
  function scheduleCommitAfterClick() {
    setTimeout(writeNodeTextLater);
  }
  // A re-render before mouseup swallows the click, so write after the click lands.
  document.addEventListener('pointerup', scheduleCommitAfterClick, { once: true });
}
nodeTextInput.addEventListener('change', writeNodeTextOnChange);
// The switch is on the diamond side when checked.
function changeDecisionShapeOnSwitch() {
  updateDecisionShape(state.selectedEditorNodeId, !decisionShapeSwitch.checked);
}
decisionShapeSwitch.addEventListener('change', changeDecisionShapeOnSwitch);
function setNodeAlignOnButtonClick(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest('button');
  if (!button)
    return;
  const id = state.selectedEditorNodeId;
  if (!id)
    return;
  const { justification, alignment } = button.dataset;
  if (justification)
    setNodeJustification(id, justification as Justification);
  if (alignment)
    setNodeAlignment(id, alignment as Alignment);
}
nodeAlignRow.addEventListener('click', setNodeAlignOnButtonClick);
function renameNodeOnCommitKey(event: KeyboardEvent) {
  const isCommitKey = event.key === 'Enter' || event.key === 'Tab';
  if (!isCommitKey)
    return;
  event.preventDefault();
  commitNodeName();
}
nodeNameInput.addEventListener('keydown', renameNodeOnCommitKey);
nodeNameInput.addEventListener('input', checkTypedNodeName);
// Click-away renames too; after a pointer press the rename waits for the click to land.
function renameNodeOnChange() {
  // A bad name stays in the box, so a click on another node can be refused and the user can fix the name.
  if (isNodeNameBoxInvalid())
    return;
  // const id = state.selectedEditorNodeId;
  const id = state.selectedEditorNodeId ?? state.selectedSubgraphId;
  const text = nodeNameInput.value;
  if (!isPointerPressed) {
    commitNodeName(id, text);
    return;
  }
  function renameNodeLater() {
    commitNodeName(id, text);
  }
  function scheduleRenameAfterClick() {
    setTimeout(renameNodeLater);
  }
  document.addEventListener('pointerup', scheduleRenameAfterClick, { once: true });
}
nodeNameInput.addEventListener('change', renameNodeOnChange);
function writeNodeNoteOnChange() {
  const id = state.selectedEditorNodeId;
  const text = nodeNotesInput.value.trim();
  if (!isPointerPressed) {
    updateNodeNote(id, text);
    return;
  }
  function writeNodeNoteLater() {
    updateNodeNote(id, text);
  }
  function scheduleNoteCommitAfterClick() {
    setTimeout(writeNodeNoteLater);
  }
  document.addEventListener('pointerup', scheduleNoteCommitAfterClick, { once: true });
}
nodeNotesInput.addEventListener('change', writeNodeNoteOnChange);
function writeNodeNoteOnEnter(event: KeyboardEvent) {
  if (event.key !== 'Enter')
    return;
  if (event.shiftKey)
    return;
  event.preventDefault();
  updateNodeNote();
}
nodeNotesInput.addEventListener('keydown', writeNodeNoteOnEnter);
function writeNodeLevelOnChange() {
  updateNodeLevel();
}
nodeLevelSelect.addEventListener('change', writeNodeLevelOnChange);
function clearSelectionOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape')
    return;
  if (event.defaultPrevented)
    return;
  selectEditorNode(null);
}
document.addEventListener('keydown', clearSelectionOnEscape);
