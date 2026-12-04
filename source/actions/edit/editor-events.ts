// import { codeBox, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectBtn, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectToggle, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { codeBox, copyIdOnSelectToggle, diagramBox, multiCopyIdsBtn, nodeCopyIdBtn, outputBox, phoneDiagramBox } from '../../app/dom.ts';
import { codeBox, diagramBox, multiCopyIdsBtn, nodeCopyIdBtn, outputBox, phoneDiagramBox } from '../../app/dom.ts';
// import { getNodeId } from '../../views/main-diagram/render-helpers.ts';
import { getNodeId, getSubgraphId } from '../../views/main-diagram/render-helpers.ts';
import { selectEditorNode } from './editor-actions.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { phonePath, state } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
// import { findAnswersLeadingTo, isPhoneShowingHistory, selectPhonePathToNode } from '../../model/phone-render.ts';
import { isPhoneShowingHistory } from '../../model/phone-render.ts';
import { findAnswersLeadingTo, selectPhonePathToNode } from '../navigation/decision-nav.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { parentOf } from '../../model/graph-slice.ts';
// import { writeChosenPath } from '../../model/path-export.ts';
import { writeChosenPath } from '../file/path-write.ts';
import { selectNodeSourceLine } from '../../views/editor-drawer/source-lines.ts';
import { saveEditorViewState } from '../file/editor-view-state.ts';
// import { connectNodesWithShiftClick } from './editor-connect.ts';
// import { toggleNodeInSelection } from './editor-multiselect.ts';
import { getSelectedNodeIds, toggleNodeInSelection } from './editor-multiselect.ts';
import { refuseMoveWhileNodeNameIsInvalid } from './editor-rename.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
import './editor-keys.ts';
import './editor-inspector-events.ts';
import './editor-class-events.ts';
import './editor-classes-dialog.ts';
// import { filterDownstreamView } from './path-view.ts';
import { filterDownstreamView, handlePhoneTapInFilteredRouteView, isNodeDrawn } from '../navigation/filtered-route-view.ts';

// async function copyNodeIdsOnSelect(event: MouseEvent, ids: string[]) {
//   // Only the user's click copies; a click that the program makes does not.
//   if (event.isTrusted) {
//     // if (copyIdOnSelectBtn.getAttribute('aria-pressed') === 'true') {
//     if (copyIdOnSelectToggle.checked) {
//       if (ids.length)
//         await navigator.clipboard.writeText(ids.join('\n'));
//     }
//   }
// }

function selectSubgraph(id: string) {
    selectNodeSourceLine(id);
    selectEditorNode(null, id);
    saveEditorViewState();
}

// export const selectClickedNode = (event: MouseEvent) => {
export const selectClickedNode = (event: MouseEvent, isRightClick = false) => {
  if (refuseMoveWhileNodeNameIsInvalid())
    return;
  const nodeEl = (event.target as HTMLElement).closest('g.node');
  const id = nodeEl ? getNodeId(nodeEl) : null;
  // Shift-click linking is off: the Link button of the multiple-node inspector adds an arrow.
  // if (event.shiftKey) {
  //   if (id) {
  //     const selectedIdBefore = state.selectedEditorNodeId;
  //     connectNodesWithShiftClick(id);
  //     // Only a first shift-click selects; a connecting one copies nothing.
  //     if (!selectedIdBefore) {
  //       if (state.selectedEditorNodeId === id)
  //         copyNodeIdsOnSelect(event, [id]);
  //     }
  //     return;
  //   }
  // }
  // if (event.metaKey) {
  if (isCommandKeyHeld(event)) {
    if (id) {
      toggleNodeInSelection(id);
      // copyNodeIdsOnSelect(event, getSelectedNodeIds());
      return;
    }
  }
  const subgraphEl = (event.target as HTMLElement).closest('g.cluster');
  if (subgraphEl) {
    selectSubgraph(getSubgraphId(subgraphEl));
    return;
  }
  // state.connectFromNodeId = null;
  if (id)
    selectNodeSourceLine(id);
  selectEditorNode(id);
  saveEditorViewState();
  if (id) {
    // copyNodeIdsOnSelect(event, [id]);
    // In the downstream view a plain click filters; shift-click and command-click returned above.
    if (state.filteredRouteView?.kind === 'downstream') {
      // A right-click selects the block for the menu and does not filter.
      if (!isRightClick) {
        filterDownstreamView(id);
        return;
      }
    }
    // selectPhonePathToNode(id, parseEdges(codeBox.value), getEditorGraph());
    // A view sets the phone path itself in render().
    if (!state.filteredRouteView)
      selectPhonePathToNode(id, parseEdges(codeBox.value), getEditorGraph());
    render();
  }
};
outputBox.addEventListener('click', selectClickedNode);

async function copyShownNodeId() {
    await navigator.clipboard.writeText(nodeCopyIdBtn.dataset.fullId!);
}
nodeCopyIdBtn.addEventListener('click', copyShownNodeId);

async function copySelectedNodeIds() {
    await navigator.clipboard.writeText(getSelectedNodeIds().join('\n'));
}
multiCopyIdsBtn.addEventListener('click', copySelectedNodeIds);

// A Shift mouse-down makes the browser extend the text selection from the Editor drawer to the click.
outputBox.addEventListener('mousedown', (event) => {
  if (event.shiftKey)
    event.preventDefault();
});

const selectPhoneChoice = async (event: MouseEvent) => {
  // A phone choice also selects and scrolls the main view to the next open decision.
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-choose], button[data-revert], button[data-undo], button[data-reset-decisions], button[data-write-path]');
  if (!target)
    return;
  const isWritePath = target.dataset.writePath !== undefined;
  if (isWritePath) {
    await writeChosenPath();
    return;
  }
  if (state.filteredRouteView) {
    const isHandled = await handlePhoneTapInFilteredRouteView(target);
    if (isHandled)
      return;
  }
  const isResetDecisions = target.dataset.resetDecisions !== undefined;
  if (isResetDecisions) {
    document.getElementById('resetBtn')!.click();
    return;
  }
  const isUndo = target.dataset.undo !== undefined;
  if (isUndo) {
    phonePath.pop();
  }
  else if (target.dataset.choose) {
    const choiceId = target.dataset.choose;
    // A main-view jump shows a decision off the phone's path; rebuild the path so the history walk reaches it.
    // const isShowingHistory = isPhoneShowingHistory();
    const isShowingHistory = isPhoneShowingHistory(state);
    if (!isShowingHistory) {
      const edges = parseEdges(codeBox.value);
      const answers = findAnswersLeadingTo(parentOf(choiceId, edges), edges, getEditorGraph());
      phonePath.length = 0;
      phonePath.push(...answers);
    }
    phonePath.push(choiceId);
  }
  else {
    const [indexStr, choiceId] = target.dataset.revert!.split(':');
    phonePath.length = Number(indexStr);
    phonePath.push(choiceId);
  }
  state.phoneFocusNodeId = null;
  state.phoneFocusUsesDecisionContext = false;
  state.phonePreviewChoiceId = null;
  await render();
  // if (state.currentBottomQ) {
  // A view can leave the open decision out of the main view.
  if (state.currentBottomQ && isNodeDrawn(state.currentBottomQ)) {
    state.currentDecisionId = state.currentBottomQ;
    selectEditorNode(state.currentBottomQ);
    // centerNodeInViewport(outputBox, diagramBox, state.currentBottomQ);
    const node = diagramBox.querySelector('[id*="flowchart-' + state.currentBottomQ + '-"]')!;
    const outputRect = outputBox.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    outputBox.scrollBy({
      left: nodeRect.left + nodeRect.width / 2 - outputRect.left - outputBox.clientWidth / 2,
      top: nodeRect.top + nodeRect.height / 2 - outputRect.top - outputBox.clientHeight / 2,
      behavior: 'smooth',
    });
  }
};
phoneDiagramBox.addEventListener('click', selectPhoneChoice);

const scrollMainViewToPhoneRow = async (event: MouseEvent) => {
  const row = (event.target as HTMLElement).closest<HTMLElement>('.phone-block, .phone-question, .phone-choice-chosen');
  if (!row)
    return;
  if (!isNodeDrawn(row.dataset.nodeId!))
    return;
  if (refuseMoveWhileNodeNameIsInvalid())
    return;
  selectNodeSourceLine(row.dataset.nodeId!);
  selectEditorNode(row.dataset.nodeId!);
  saveEditorViewState();
  // A tap on a side node does what a click on that node in the main view does.
  if (row.closest('.phone-side-path')) {
    if (state.filteredRouteView?.kind === 'downstream') {
      filterDownstreamView(row.dataset.nodeId!);
      return;
    }
    if (!state.filteredRouteView)
      selectPhonePathToNode(row.dataset.nodeId!, parseEdges(codeBox.value), getEditorGraph());
    await render();
  }
  const node = diagramBox.querySelector('[id*="flowchart-' + row.dataset.nodeId + '-"]')!;
  const outputRect = outputBox.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  outputBox.scrollBy({
    left: nodeRect.left + nodeRect.width / 2 - outputRect.left - outputBox.clientWidth / 2,
    top: nodeRect.top + nodeRect.height / 2 - outputRect.top - outputBox.clientHeight / 2,
    behavior: 'smooth',
  });
};
phoneDiagramBox.addEventListener('click', scrollMainViewToPhoneRow);

// const togglePhoneSidePath = async (event: MouseEvent) => {
const togglePhoneOpenPart = async (event: MouseEvent) => {
  // const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-side-toggle]');
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-open-toggle]');
  if (!button)
    return;
  // const key = button.dataset.sideToggle!;
  // if (!state.phoneOpenSidePaths.delete(key))
  //   state.phoneOpenSidePaths.add(key);
  const key = button.dataset.openToggle!;
  if (!state.phoneOpenKeys.delete(key))
    state.phoneOpenKeys.add(key);
  // renderPhone scrolls to the bottom; the tapped place must stay in view.
  const historyTop = phoneDiagramBox.querySelector('#phoneHistory')!.scrollTop;
  const footerTop = phoneDiagramBox.querySelector('#phoneFooter')!.scrollTop;
  // A node can be drawn twice, so the place of the tapped button tells which note was opened.
  const toggleSelector = `[data-open-toggle="${CSS.escape(key)}"]`;
  const toggleIndex = [...phoneDiagramBox.querySelectorAll(toggleSelector)].indexOf(button);
  const noteNodeId = button.dataset.noteOf;
  await render();
  phoneDiagramBox.querySelector('#phoneHistory')!.scrollTop = historyTop;
  phoneDiagramBox.querySelector('#phoneFooter')!.scrollTop = footerTop;
  if (!noteNodeId)
    return;
  if (!state.phoneOpenKeys.has(key))
    return;
  // const openedArea = phoneDiagramBox.querySelectorAll(toggleSelector)[toggleIndex].closest('.phone-note-area')!;
  // The note box stands right above the row of its button.
  const openedButton = phoneDiagramBox.querySelectorAll(toggleSelector)[toggleIndex];
  const noteBox = openedButton.closest('.phone-side-badges')!.previousElementSibling!;
  // The node under the button comes into view first; the note wins if both do not fit.
  openedButton.closest('.phone-side-area, .phone-note-area')!.nextElementSibling!.scrollIntoView({ block: 'nearest' });
  // 'nearest' leaves a fully visible note where it is.
  // openedArea.querySelector('.phone-note')!.scrollIntoView({ block: 'nearest' });
  noteBox.scrollIntoView({ block: 'nearest' });
};
// phoneDiagramBox.addEventListener('click', togglePhoneSidePath);
phoneDiagramBox.addEventListener('click', togglePhoneOpenPart);
