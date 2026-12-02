// import { addDecisionBlockMenuBtn, addStaticBlockMenuBtn, outputBox, viewportMenu } from '../../app/dom.ts';
import { outputBox, viewportMenu } from '../../app/dom.ts';
// import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
// import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editor-add-standalone.ts';
// import '../../actions/edit/editor-add-standalone.ts';
import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editor-add-standalone.ts';
import { selectClickedNode } from '../../actions/edit/editor-events.ts';
import { runInspectorAction } from '../../actions/edit/editor-inspector-events.ts';
import { insertDecisionWithTwoChoicesBefore } from '../../actions/edit/editor-insert-before.ts';
import { findDetachMove, findMergeMove, isAlreadyLinked } from '../../actions/edit/editor-connect.ts';
import { linkSelectedNodes, moveArrowOfSelectedNodes, swapSelectedNodes } from '../../actions/edit/editor-multi-node.ts';
import { getSelectedNodeIds } from '../../actions/edit/editor-multiselect.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from '../../actions/edit/editor-remove.ts';
import { refuseEditInFilteredRouteView } from '../../actions/navigation/filtered-route-view.ts';
import { state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import type { EditorGraph, EditorNodeKind } from '../../model/editor-types.ts';
import { findViewEditRefusal } from '../../model/filtered-route-view-model.ts';
import { buildSourceWithNodesSwapped } from '../../model/source-edit.ts';
import { VIEW_EDIT_BY_ACTION } from '../inspector/node-inspector.ts';
import { getNodeId } from './render-helpers.ts';

interface MenuContext {
  graph: EditorGraph;
  selectedIds: string[];
}

interface MenuItem {
  text: string;
  action: string;
  isShown: (context: MenuContext) => boolean;
  run: () => void;
}

function isOneNodeOfKind(...kinds: EditorNodeKind[]) {
  return (context: MenuContext) => {
    if (context.selectedIds.length !== 1)
      return false;
    return kinds.includes(context.graph.nodes.get(context.selectedIds[0])!.kind);
  };
}

// One block or several, and none of them is a choice.
function isRemovableSelection(context: MenuContext) {
  if (context.selectedIds.length === 0)
    return false;
  return context.selectedIds.every((id) => context.graph.nodes.get(id)!.kind !== 'choice');
}

function isPairOfBlocksThatSwapChangesText(context: MenuContext) {
  if (context.selectedIds.length !== 2)
    return false;
  const [firstId, secondId] = context.selectedIds;
  const isEveryBlock = context.selectedIds.every((id) => context.graph.nodes.get(id)!.kind === 'block');
  if (!isEveryBlock)
    return false;
  return buildSourceWithNodesSwapped(context.graph, firstId, secondId) !== context.graph.lines.join('\n');
}

function isPairNotLinked(context: MenuContext) {
  if (context.selectedIds.length !== 2)
    return false;
  return !isAlreadyLinked(context.graph, context.selectedIds[0], context.selectedIds[1]);
}

function canMoveArrow(findMove: typeof findDetachMove) {
  return (context: MenuContext) => typeof findMove(context.graph, context.selectedIds) !== 'string';
}

function removeAndConnectSelection() {
  if (state.multiSelectedNodeIds.length >= 2) {
    removeNodesAndConnectParentsToChild([...state.multiSelectedNodeIds]);
    return;
  }
  runInspectorAction('remove');
}

function removeAndDisconnectSelection() {
  if (state.multiSelectedNodeIds.length >= 2) {
    removeNodesAndDisconnectChild([...state.multiSelectedNodeIds]);
    return;
  }
  runInspectorAction('remove-disconnect-child');
}

function addStandaloneBlockInView(addBlock: () => Promise<void>) {
  if (refuseEditInFilteredRouteView('addStandaloneBlock', null))
    return;
  appendEditorAction(addBlock);
}

// The one list of menu items, in the order the menu shows them. "Add decision after" is left out: it has the text of "Insert Decision After".
const MENU_ITEMS: MenuItem[] = [
  { text: 'Insert Decision Before', action: 'insert-decision-before-two-choices', isShown: isOneNodeOfKind('question', 'block'), run: insertDecisionWithTwoChoicesBefore },
  { text: 'Insert Decision & Leading Choice Before', action: 'insert-decision-before', isShown: isOneNodeOfKind('question', 'block'), run: () => runInspectorAction('insert-decision-before') },
  { text: 'Insert Decision After', action: 'insert-decision-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => runInspectorAction('insert-decision-after') },
  { text: 'Insert Block Before', action: 'insert-static-before', isShown: isOneNodeOfKind('question', 'block'), run: () => runInspectorAction('insert-static-before') },
  { text: 'Insert Block After', action: 'insert-static-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => runInspectorAction('insert-static-after') },
  { text: 'Add Choice', action: 'add-choice', isShown: isOneNodeOfKind('question'), run: () => runInspectorAction('add-choice') },
  { text: 'Remove Choice', action: 'remove-choice', isShown: isOneNodeOfKind('choice'), run: () => runInspectorAction('remove-choice') },
  { text: 'Remove Choices', action: 'remove-choices', isShown: isOneNodeOfKind('question'), run: () => runInspectorAction('remove-choices') },
  { text: 'Remove and disconnect', action: 'remove-disconnect-child', isShown: isRemovableSelection, run: removeAndDisconnectSelection },
  { text: 'Remove & delink', action: 'remove', isShown: isRemovableSelection, run: removeAndConnectSelection },
  { text: 'Swap', action: 'swap-nodes', isShown: isPairOfBlocksThatSwapChangesText, run: swapSelectedNodes },
  { text: 'Split Off', action: 'detach-node', isShown: canMoveArrow(findDetachMove), run: () => moveArrowOfSelectedNodes(findDetachMove) },
  { text: 'Splice Between', action: 'merge-node', isShown: canMoveArrow(findMergeMove), run: () => moveArrowOfSelectedNodes(findMergeMove) },
  { text: 'Link', action: 'link-nodes', isShown: isPairNotLinked, run: linkSelectedNodes },
  { text: 'Add Block After', action: 'add-static-after', isShown: isOneNodeOfKind('choice'), run: () => runInspectorAction('add-static-after') },
  { text: 'Add Decision Block', action: 'addStandaloneDecisionBlock', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneDecisionBlock) },
  { text: 'Add Static Block', action: 'addStandaloneStaticBlock', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneStaticBlock) },
];

function createMenuButton(item: MenuItem, context: MenuContext) {
  const button = document.createElement('button');
  button.type = 'button';
  button.role = 'menuitem';
  button.textContent = item.text;
  button.dataset.menuAction = item.action;
  const edit = VIEW_EDIT_BY_ACTION[item.action];
  if (edit) {
    if (context.selectedIds.length === 1) {
      const refusal = findViewEditRefusal(state.filteredRouteView, context.graph, edit, context.selectedIds[0]);
      if (refusal) {
        button.disabled = true;
        button.title = refusal;
      }
    }
  }
  return button;
}

// A right-click on a block that is not selected selects it; a right-click on a selected block or on empty space keeps the selection.
function selectBlockUnderCursor(event: MouseEvent) {
  const nodeEl = (event.target as HTMLElement).closest('g.node');
  if (!nodeEl)
    return true;
  const id = getNodeId(nodeEl);
  if (getSelectedNodeIds().includes(id))
    return true;
  selectClickedNode(event, true);
  return getSelectedNodeIds().includes(id);
}

// function openViewportMenu(event: MouseEvent) {
//   event.preventDefault();
//   if (refuseEditInFilteredRouteView('addStandaloneBlock', null))
//     return;
//   viewportMenu.style.left = event.clientX + 'px';
//   viewportMenu.style.top = event.clientY + 'px';
//   viewportMenu.hidden = false;
// }
function openViewportMenu(event: MouseEvent) {
  event.preventDefault();
  if (!selectBlockUnderCursor(event))
    return;
  const graph = getEditorGraph();
  // A subgraph has no node here.
  const selectedIds = getSelectedNodeIds().filter((id) => graph.nodes.has(id));
  const context: MenuContext = { graph, selectedIds };
  const shownItems = MENU_ITEMS.filter((item) => item.isShown(context));
  viewportMenu.replaceChildren(...shownItems.map((item) => createMenuButton(item, context)));
  viewportMenu.style.left = event.clientX + 'px';
  viewportMenu.style.top = event.clientY + 'px';
  viewportMenu.hidden = false;
}

function runClickedMenuItem(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-menu-action]');
  if (!button)
    return;
  MENU_ITEMS.find((item) => item.action === button.dataset.menuAction)!.run();
}

function closeViewportMenu() {
  viewportMenu.hidden = true;
}

function closeViewportMenuOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape')
    closeViewportMenu();
}

outputBox.addEventListener('contextmenu', openViewportMenu);
viewportMenu.addEventListener('click', runClickedMenuItem);
document.addEventListener('click', closeViewportMenu);
document.addEventListener('keydown', closeViewportMenuOnEscape);
