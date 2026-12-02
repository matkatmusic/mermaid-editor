// import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
// import { CHOICE_REMOVAL_REFUSAL, INSPECTOR_TITLES } from '../../model/editor-types.ts';
import { INSPECTOR_TITLES } from '../../model/editor-types.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
// import { getNodeNamePart, getParentQuestionId, showNameCheck } from '../../actions/edit/editor-rename.ts';
// import { checkNodeName, getNodeNamePart, getParentQuestionId } from '../../model/node-name.ts';
// import { checkNodeName, checkSubgraphId, getNodeNamePart, getParentQuestionId } from '../../model/node-name.ts';
import { checkNodeName, checkSubgraphId, getNodeNamePart, getParentQuestionId, getSubgraphNamePart } from '../../model/node-name.ts';
import type { NameCheck } from '../../model/node-name.ts';
// import { decisionShapeRow, decisionShapeSwitch, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameInput, nodeParentLabel, destinationRow, destinationSelect, nodeAlignRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorDismissBtn, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeNotesInput, nodeNotesRow, nodeTextInput, walkBackBtn } from '../../app/dom.ts';
import { decisionShapeRow, decisionShapeSwitch, inspectorNotice, nodeKindChoiceBox, nodeKindQuestionBox, nodeKindStaticBox, nodeNameCheck, nodeNameInput, nodeParentLabel, destinationRow, destinationSelect, nodeAlignRow, nodeClassRow, nodeInspector, nodeInspectorActions, nodeInspectorControls, nodeInspectorDismissBtn, nodeInspectorRemovalPreview, nodeInspectorTitle, nodeNotesInput, nodeNotesRow, nodeTextInput, walkBackBtn, nodeLevelRow, nodeLevelSelect } from '../../app/dom.ts';
// import { nodeKindRow } from '../../app/dom.ts';
import { nodeCopyIdBtn, nodeKindRow } from '../../app/dom.ts';
import { renderMultiNodeInspector } from './multi-node-inspector.ts';
import { findSubgraph } from '../../model/subgraph.ts';
import type { Subgraph } from '../../model/subgraph.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import { findOutgoingDestination } from '../../model/source-edit.ts';
// import { decodeLabelLineBreaks, decodeLabelQuotes, getOneLineLabel } from '../../model/editor-parse.ts';
import { decodeLabelLineBreaks, getOneLineLabel } from '../../model/editor-parse.ts';
import { getNodeTextFieldText } from '../../model/block-text.ts';
import { renderClassPicker } from './node-inspector-class.ts';
import { getNodeAlign } from '../../model/node-align.ts';
import { findClassDef, findClassOfNode } from '../../model/class-lines.ts';
import { clearInspectorFocus, updateNodeInspectorPosition } from './node-inspector-focus.ts';
import { applyInspectorExtraHeight } from './inspector-resize.ts';
import { showDestinationInInput } from './destination-picker.ts';
import { ACTION_ICONS } from './action-icons.ts';
// import { disableRefusedButtons } from '../../actions/navigation/path-view.ts';
// import { isViewLimitingEdits } from '../../model/path-view-model.ts';
import { findViewEditRefusal, isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';
import type { ViewEdit } from '../../model/filtered-route-view-model.ts';

// function beginInlineEdit(nodeEl: Element, id: string, kind: EditorNodeKind) {
//   const label = nodeEl.querySelector('.nodeLabel') as HTMLElement | null;
//   if (!label)
//     return;
//   label.contentEditable = 'true';
//   label.focus();
//   let committed = false;
//   const commit = () => {
//     if (committed)
//       return;
//     committed = true;
//     label.contentEditable = 'false';
//     const text = (label.textContent ?? '').trim();
//     const graph = editorGraph();
//     const node = graph.nodes.get(id);
//     if (!node)
//       return;
//     const newToken = kind === 'question' ? `${id}{"${text}"}` : `${id}["${text}"]`;
//     const lines = graph.lines.slice();
//     lines[node.lineIndex] = replaceDeclarationInLine(lines[node.lineIndex], id, newToken);
//     executeEditorAction(() => applyEditorSource(lines.join('\n')));
//   };
//   label.addEventListener('keydown', (event) => {
//     if ((event as KeyboardEvent).key !== 'Enter')
//       return;
//     event.preventDefault();
//     commit();
//   });
//   label.addEventListener('blur', commit, { once: true });
// }

export function showNameCheck(check: NameCheck) {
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
    return 'error' in checkSubgraphId(graph, state.selectedSubgraphId, nodeNameInput.value);
  const node = graph.nodes.get(state.selectedEditorNodeId ?? '');
  if (!node)
    return false;
  return 'error' in checkNodeName(graph, node, nodeNameInput.value);
}

let hideNoticeTimer: ReturnType<typeof setTimeout> | undefined;

export function showInspectorNotice(text: string) {
  inspectorNotice.textContent = text;
  inspectorNotice.hidden = false;
  clearTimeout(hideNoticeTimer);
  hideNoticeTimer = setTimeout(hideInspectorNotice, 4000);
}

function hideInspectorNotice() {
  inspectorNotice.hidden = true;
}

export function createInspectorActionButton(action: string, label: string, spanTwoColumns = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  // button.textContent = label;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = `<svg viewBox="0 0 48 40" aria-hidden="true">${ACTION_ICONS[action]}</svg>`;
  button.classList.toggle('span-2', spanTwoColumns);
  return button;
}

function createButtonDivider() {
    const divider = document.createElement('span');
    divider.className = 'button-divider';
    divider.setAttribute('role', 'separator');
    divider.setAttribute('aria-orientation', 'vertical');
    return divider;
}

// The coding standard for node names is capitals and underscores, so the boxforces it while the user types.
function forceNodeNameFormat() {
  // A subgraph id keeps its letter case, and a space in it is refused.
  if (state.selectedSubgraphId)
    return;
  const { selectionStart, selectionEnd } = nodeNameInput;
  nodeNameInput.value = nodeNameInput.value.toUpperCase().replace(/ /g, '_');
  nodeNameInput.setSelectionRange(selectionStart, selectionEnd);
}
nodeNameInput.addEventListener('input', forceNodeNameFormat);

// The inspector buttons that a view can refuse; a button that is not listed is always allowed.
export const VIEW_EDIT_BY_ACTION: Record<string, ViewEdit> = {
  'remove': 'removeNode',
  'remove-disconnect-child': 'removeNode',
  'remove-choice': 'removeNode',
  'remove-choices': 'removeChoices',
  'add-choice': 'addChoice',
  'add-static-after': 'addStaticAfter',
  'insert-static-after': 'insertStaticAfter',
};

function disableRefusedButtons(buttons: HTMLButtonElement[], graph: EditorGraph, nodeId: string) {
  for (const button of buttons) {
    const edit = VIEW_EDIT_BY_ACTION[button.dataset.action!];
    if (!edit)
      continue;
    const refusal = findViewEditRefusal(state.filteredRouteView, graph, edit, nodeId);
    if (!refusal)
      continue;
    button.disabled = true;
    button.title = refusal;
  }
}

// A subgraph has only a name (its id) and a text (its title).
// function renderSubgraphInspector(subgraph: Subgraph) {
function renderSubgraphInspector(subgraph: Subgraph, graph: EditorGraph) {
    nodeInspector.hidden = false;
    nodeKindRow.hidden = true;
    nodeNotesRow.hidden = true;
    // nodeClassRow.hidden = true;
    nodeClassRow.hidden = false;
    renderClassPicker(subgraph);
    nodeLevelRow.hidden = true;
    destinationRow.hidden = true;
    walkBackBtn.hidden = true;
    nodeInspectorActions.hidden = true;
    nodeInspectorRemovalPreview.hidden = true;
    nodeInspectorControls.hidden = false;
    nodeInspectorTitle.textContent = 'Subgraph';
    nodeInspectorDismissBtn.textContent = 'Close';
    // nodeNameInput.value = subgraph.id;
    // showNameCheck({ fullId: subgraph.id });
    nodeNameInput.value = getSubgraphNamePart(subgraph.id);
    showNameCheck(checkSubgraphId(graph, subgraph.id, nodeNameInput.value));
    // nodeTextInput.value = decodeLabelLineBreaks(decodeLabelQuotes(subgraph.label));
    nodeTextInput.value = getNodeTextFieldText(subgraph.label);
    nodeTextInput.style.textAlign = '';
    applyInspectorExtraHeight();
    updateNodeInspectorPosition();
}

export function renderNodeInspector() {
  let graph: EditorGraph;
  try {
    graph = getEditorGraph();
  }
  catch {
    nodeInspector.hidden = true;
    clearInspectorFocus();
    return;
  }
  const isMultiSelection = state.multiSelectedNodeIds.length >= 2;
  // renderMultiNodeInspector(isMultiSelection);
  renderMultiNodeInspector(graph);
  if (isMultiSelection) {
    nodeInspector.hidden = false;
    // The hidden rows under the panel give it the height of the single-node inspector.
    nodeKindRow.hidden = false;
    nodeAlignRow.hidden = false;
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
  const node = graph.nodes.get(state.selectedEditorNodeId ?? '');
  nodeInspector.hidden = !node;
  if (!node) {
    decisionShapeRow.hidden = true;
    nodeAlignRow.hidden = true;
    nodeTextInput.value = '';
    nodeNotesInput.value = '';
    nodeLevelSelect.value = '';
    clearInspectorFocus();
    return;
  }
  const previewing = !!state.pendingRemoval;
  nodeKindRow.hidden = false;
  nodeInspectorTitle.textContent = INSPECTOR_TITLES[node.kind];
  // nodeTextInput.value = decodeLabelLineBreaks(decodeLabelQuotes(node.label));
  nodeTextInput.value = getNodeTextFieldText(node.label);
  nodeKindStaticBox.checked = node.kind === 'block';
  nodeKindQuestionBox.checked = node.kind === 'question';
  nodeKindChoiceBox.checked = node.kind === 'choice';
  decisionShapeRow.hidden = node.kind !== 'question';
  decisionShapeSwitch.checked = !node.isHexagon;
  const parentId = getParentQuestionId(graph, node.id);
  const parentText = parentId === undefined ? 'parent: none' : `- parent: ${parentId}`;
  nodeParentLabel.textContent = node.kind === 'choice' ? parentText : '';
  nodeNameInput.value = getNodeNamePart(graph, node);
  showNameCheck({ fullId: node.id });
  nodeNotesInput.value = decodeLabelLineBreaks(node.note);
  const nodeAlign = getNodeAlign(graph.lines, node.id);
  nodeTextInput.style.textAlign = nodeAlign.justification;
  for (const button of nodeAlignRow.querySelectorAll('button')) {
    const isJustificationPressed = button.dataset.justification === nodeAlign.justification;
    const isAlignmentPressed = button.dataset.alignment === nodeAlign.alignment;
    button.setAttribute('aria-pressed', String(isJustificationPressed || isAlignmentPressed));
  }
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
  nodeInspectorRemovalPreview.hidden = !previewing;
  nodeInspectorActions.hidden = previewing;
  walkBackBtn.hidden = previewing;
  nodeInspectorControls.hidden = previewing;
  if (previewing) {
    applyInspectorExtraHeight();
    updateNodeInspectorPosition();
    return;
  }
  const hasParent = graph.edges.some((edge) => edge.to === node.id);
  walkBackBtn.disabled = !hasParent;
  // const actions: HTMLButtonElement[] = [createInspectorActionButton('remove', 'Remove')];
  // const actions: HTMLButtonElement[] = [
  //   createInspectorActionButton('remove', 'Connect Parent to Child and Delete Node'),
  //   createInspectorActionButton('remove-disconnect-child', 'Disconnect Child and Delete Node'),
  // ];
  // const actions: HTMLButtonElement[] = node.kind === 'choice'
  const actions: HTMLElement[] = node.kind === 'choice'
    ? [createInspectorActionButton('remove-choice', 'Remove choice')]
    : [
      createInspectorActionButton('remove', 'Connect Parent to Child and Delete Node'),
      createInspectorActionButton('remove-disconnect-child', 'Disconnect Child and Delete Node'),
    ];
  actions.push(createButtonDivider());
  if (node.kind === 'question')
    actions.push(
      // createInspectorActionButton('add-choice', 'Add choice'),
      // createInspectorActionButton('remove-choices', 'Remove choices'),
      // createInspectorActionButton('insert-static-before', 'insert static block before'),
      // createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
      createInspectorActionButton('insert-static-before', 'insert static block before'),
      createButtonDivider(),
      createInspectorActionButton('remove-choices', 'Remove choices'),
      createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
      createInspectorActionButton('add-choice', 'Add choice'),
    );
  else if (node.kind === 'block')
    actions.push(
      // createInspectorActionButton('add-decision-after', 'add Decision block after'),
      // createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
      // createInspectorActionButton('insert-static-after', 'Insert static block after'),
      // createInspectorActionButton('insert-static-before', 'insert static block before'),
      // createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
      createInspectorActionButton('insert-static-after', 'Insert static block after'),
      createInspectorActionButton('insert-static-before', 'insert static block before'),
      createButtonDivider(),
      createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
      createInspectorActionButton('insert-decision-before', 'insert Decision & leading choice before'),
      createInspectorActionButton('add-decision-after', 'add Decision block after'),
    );
  else if (node.kind === 'choice')
    actions.push(
      // createInspectorActionButton('add-decision-after', 'add Decision block after'),
      // createInspectorActionButton('add-static-after', 'add static block after'),
      // createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
      // createInspectorActionButton('insert-static-after', 'Insert static block after'),
      createInspectorActionButton('insert-static-after', 'Insert static block after'),
      createInspectorActionButton('add-static-after', 'add static block after'),
      createButtonDivider(),
      createInspectorActionButton('insert-decision-after', 'Insert decision block after'),
      createInspectorActionButton('add-decision-after', 'add Decision block after'),
    );
  // The line before Walk back.
  actions.push(createButtonDivider());
  // disableRefusedButtons(actions, graph, node.id);
  disableRefusedButtons(actions.filter((part) => part instanceof HTMLButtonElement), graph, node.id);
  // if (node.kind === 'choice') {
  //   // The first two buttons remove the node.
  //   for (const button of actions.slice(0, 2)) {
  //     button.disabled = true;
  //     button.title = CHOICE_REMOVAL_REFUSAL;
  //   }
  // }
  nodeInspectorActions.replaceChildren(...actions);
  const hasDestination = node.kind !== 'question';
  destinationRow.hidden = !hasDestination;
  // A filtered route view does not allow a new destination.
  // if (state.pathView)
  if (isViewLimitingEdits(state.filteredRouteView))
    destinationRow.hidden = true;
  destinationSelect.replaceChildren();
  if (hasDestination) {
    destinationSelect.add(new Option('Terminal', ''));
    destinationSelect.add(new Option('New static block', NEW_STATIC_DESTINATION));
    destinationSelect.add(new Option('New Decision block', NEW_DECISION_DESTINATION));
    const destination = findOutgoingDestination(node.id, graph);
    const candidates = Array.from(graph.nodes.values());
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      const isSelf = candidate.id === node.id;
      const isHiddenChoice = candidate.kind === 'choice' && candidate.id !== destination;
      if (isSelf)
        continue;
      if (isHiddenChoice)
        continue;
      destinationSelect.add(new Option(`${getOneLineLabel(candidate.label)} (${candidate.id})`, candidate.id));
    }
    if (destination) {
      if (!graph.nodes.has(destination))
        destinationSelect.add(new Option(destination, destination));
    }
    destinationSelect.value = destination ?? '';
    nodeInspectorDismissBtn.textContent = destination ? 'Cancel' : 'Close';
  }
  else {
    nodeInspectorDismissBtn.textContent = 'Cancel';
  }
  showDestinationInInput();
  applyInspectorExtraHeight();
  updateNodeInspectorPosition();
}

