// import { addDecisionBlockMenuBtn, addStaticBlockMenuBtn, outputBox, viewportMenu } from '../../app/dom.ts';
// import { outputBox, viewportMenu } from '../../app/dom.ts';
import { actionMenuPicture, diagramBox, outputBox, viewportMenu } from '../../app/dom.ts';
// import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
// import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editor-add-standalone.ts';
// import '../../actions/edit/editor-add-standalone.ts';
import { appendEditorAction } from '../../actions/edit/editor-actions.ts';
import { addStandaloneDecisionBlock, addStandaloneStaticBlock } from '../../actions/edit/editor-add-standalone.ts';
import { selectClickedNode } from '../../actions/edit/editor-events.ts';
import { runInspectorAction } from '../../actions/edit/editor-inspector-events.ts';
// import { insertDecisionWithTwoChoicesBefore } from '../../actions/edit/editor-insert-before.ts';
import { addLeadingStaticBlock, insertDecisionWithTwoChoicesBefore } from '../../actions/edit/editor-insert-before.ts';
// import { findDetachMove, findMergeMove, isAlreadyLinked } from '../../actions/edit/editor-connect.ts';
import { buildSourceWithArrowMoved, buildSourceWithNodesLinked, findDetachMove, findMergeMove, isAlreadyLinked } from '../../actions/edit/editor-connect.ts';
import type { ArrowMove } from '../../actions/edit/editor-connect.ts';
import { linkSelectedNodes, moveArrowOfSelectedNodes, swapSelectedNodes } from '../../actions/edit/editor-multi-node.ts';
import { getSelectedNodeIds } from '../../actions/edit/editor-multiselect.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from '../../actions/edit/editor-remove.ts';
import { refuseEditInFilteredRouteView } from '../../actions/navigation/filtered-route-view.ts';
import { state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import type { EditorGraph, EditorNodeKind } from '../../model/editor-types.ts';
import { findChangedBlockIds } from '../../model/changed-blocks.ts';
// import { findViewEditRefusal } from '../../model/filtered-route-view-model.ts';
import { findViewEditRefusal, isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';
// import { buildSourceWithNodesSwapped } from '../../model/source-edit.ts';
import { buildBlockRemovedSource, buildChoiceAddedSource, buildChoiceRemovedSource, buildChoicesRemovedSource, buildDecisionInsertedAfterSource, buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildLeadingStaticAddedSource, buildQuestionRemovedSource,buildSourceWithNodesDisconnected, buildSourceWithNodesRemoved, buildSourceWithNodesSwapped, buildStaticAddedAfterSource, buildStaticInsertedAfterSource, buildStaticInsertedBeforeSource } from '../../model/source-edit.ts';
import { VIEW_EDIT_BY_ACTION } from '../inspector/node-inspector.ts';
import { ACTION_MENU_PICTURES } from './action-menu-pictures.ts';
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
  // The diagram text after the action, for the hover: no save, no draw, no undo step.
  buildSourceAfter: (context: MenuContext) => string;
}

// The text functions of the actions on one selected block take the graph and the id.
function buildSourceAfterOneBlock(buildSource: (graph: EditorGraph, nodeId: string) => string) {
  return (context: MenuContext) => buildSource(context.graph, context.selectedIds[0]);
}

function buildSourceAfterNoChange(context: MenuContext) {
  return context.graph.lines.join('\n');
}

function buildSourceAfterRemoveAndDelink(context: MenuContext) {
  if (context.selectedIds.length >= 2)
    return buildSourceWithNodesRemoved(context.graph.lines.join('\n'), context.selectedIds);
  const nodeId = context.selectedIds[0];
  const kind = context.graph.nodes.get(nodeId)!.kind;
  if (kind === 'block')
    return buildBlockRemovedSource(context.graph, nodeId);
  const choiceIds = context.graph.edges.filter((edge) => edge.from === nodeId).map((edge) => edge.to);
  // A decision with no choice has no path to keep.
  if (choiceIds.length === 0)
    return buildSourceWithNodesRemoved(context.graph.lines.join('\n'), [nodeId]);
  return buildQuestionRemovedSource(context.graph, nodeId, choiceIds, 0);
}

function buildSourceAfterArrowMove(findMove: typeof findDetachMove) {
  return (context: MenuContext) => buildSourceWithArrowMoved(context.graph, findMove(context.graph, context.selectedIds) as ArrowMove);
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
  { text: 'Insert Decision Before', action: 'insert-decision-before-two-choices', isShown: isOneNodeOfKind('question', 'block'), run: insertDecisionWithTwoChoicesBefore, buildSourceAfter: buildSourceAfterOneBlock(buildDecisionWithTwoChoicesInsertedBeforeSource) },
  { text: 'Insert Decision & Leading Choice Before', action: 'insert-decision-before', isShown: isOneNodeOfKind('question', 'block'), run: () => runInspectorAction('insert-decision-before'), buildSourceAfter: buildSourceAfterOneBlock(buildDecisionInsertedBeforeSource) },
  { text: 'Insert Decision After', action: 'insert-decision-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => runInspectorAction('insert-decision-after'), buildSourceAfter: (context) => buildDecisionInsertedAfterSource(context.graph, context.selectedIds[0], isViewLimitingEdits(state.filteredRouteView)) },
  { text: 'Insert Block Before', action: 'insert-static-before', isShown: isOneNodeOfKind('question', 'block'), run: () => runInspectorAction('insert-static-before'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticInsertedBeforeSource) },
  { text: 'Add Leading Block', action: 'add-leading-static', isShown: isOneNodeOfKind('question', 'block'), run: addLeadingStaticBlock, buildSourceAfter: buildSourceAfterOneBlock(buildLeadingStaticAddedSource) },
  { text: 'Insert Block After', action: 'insert-static-after', isShown: isOneNodeOfKind('block', 'choice'), run: () => runInspectorAction('insert-static-after'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticInsertedAfterSource) },
  { text: 'Add Choice', action: 'add-choice', isShown: isOneNodeOfKind('question'), run: () => runInspectorAction('add-choice'), buildSourceAfter: buildSourceAfterOneBlock(buildChoiceAddedSource) },
  { text: 'Remove Choice', action: 'remove-choice', isShown: isOneNodeOfKind('choice'), run: () => runInspectorAction('remove-choice'), buildSourceAfter: buildSourceAfterOneBlock(buildChoiceRemovedSource) },
  { text: 'Remove Choices', action: 'remove-choices', isShown: isOneNodeOfKind('question'), run: () => runInspectorAction('remove-choices'), buildSourceAfter: buildSourceAfterOneBlock(buildChoicesRemovedSource) },
  { text: 'Remove and disconnect', action: 'remove-disconnect-child', isShown: isRemovableSelection, run: removeAndDisconnectSelection, buildSourceAfter: (context) => buildSourceWithNodesDisconnected(context.graph, context.selectedIds) },
  { text: 'Remove & delink', action: 'remove', isShown: isRemovableSelection, run: removeAndConnectSelection, buildSourceAfter: buildSourceAfterRemoveAndDelink },
  { text: 'Swap', action: 'swap-nodes', isShown: isPairOfBlocksThatSwapChangesText, run: swapSelectedNodes, buildSourceAfter: (context) => buildSourceWithNodesSwapped(context.graph, context.selectedIds[0], context.selectedIds[1]) },
  { text: 'Split Off', action: 'detach-node', isShown: canMoveArrow(findDetachMove), run: () => moveArrowOfSelectedNodes(findDetachMove), buildSourceAfter: buildSourceAfterArrowMove(findDetachMove) },
  { text: 'Splice Between', action: 'merge-node', isShown: canMoveArrow(findMergeMove), run: () => moveArrowOfSelectedNodes(findMergeMove), buildSourceAfter: buildSourceAfterArrowMove(findMergeMove) },
  { text: 'Link', action: 'link-nodes', isShown: isPairNotLinked, run: linkSelectedNodes, buildSourceAfter: (context) => buildSourceWithNodesLinked(context.graph, context.selectedIds[0], context.selectedIds[1]) },
  { text: 'Add Block After', action: 'add-static-after', isShown: isOneNodeOfKind('choice'), run: () => runInspectorAction('add-static-after'), buildSourceAfter: buildSourceAfterOneBlock(buildStaticAddedAfterSource) },
  // The action keys of the last two are the keys of their pictures.
  { text: 'Add Decision Block', action: 'add-standalone-decision', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneDecisionBlock), buildSourceAfter: buildSourceAfterNoChange },
  { text: 'Add Static Block', action: 'add-standalone-static', isShown: () => true, run: () => addStandaloneBlockInView(addStandaloneStaticBlock), buildSourceAfter: buildSourceAfterNoChange },
];

// The menu context of the open menu: the hover reads the blocks and the selection from it.
let openMenuContext: MenuContext | null = null;

function clearMenuHover() {
  actionMenuPicture.hidden = true;
  for (const nodeEl of diagramBox.querySelectorAll('g.node.menu-dimmed'))
    nodeEl.classList.remove('menu-dimmed');
}

function placePictureBoxBesideMenu(button: HTMLElement) {
  const pictureBoxWidth = 294;
  const pictureBoxHeight = 170;
  const menuBox = viewportMenu.getBoundingClientRect();
  const hasRoomRightOfMenu = menuBox.right + 8 + pictureBoxWidth <= window.innerWidth;
  actionMenuPicture.style.left = (hasRoomRightOfMenu ? menuBox.right + 8 : menuBox.left - 8 - pictureBoxWidth) + 'px';
  actionMenuPicture.style.top = Math.min(button.getBoundingClientRect().top, window.innerHeight - pictureBoxHeight) + 'px';
}

// The hover of an item: its picture beside the menu, and every block that the action leaves alone is dimmed.
function showMenuHover(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-menu-action]');
  if (!button) {
    clearMenuHover();
    return;
  }
  const item = MENU_ITEMS.find((candidate) => candidate.action === button.dataset.menuAction)!;
  actionMenuPicture.innerHTML = ACTION_MENU_PICTURES[item.action];
  placePictureBoxBesideMenu(button);
  actionMenuPicture.hidden = false;
  const changedBlockIds = findChangedBlockIds(openMenuContext!.graph, item.buildSourceAfter(openMenuContext!));
  const brightBlockIds = new Set([...openMenuContext!.selectedIds, ...changedBlockIds]);
  for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
    if (!brightBlockIds.has(getNodeId(nodeEl)))
      nodeEl.classList.add('menu-dimmed');
  }
}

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
  openMenuContext = context;
  clearMenuHover();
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
  clearMenuHover();
}

function closeViewportMenuOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape')
    closeViewportMenu();
}

outputBox.addEventListener('contextmenu', openViewportMenu);
viewportMenu.addEventListener('click', runClickedMenuItem);
viewportMenu.addEventListener('mouseover', showMenuHover);
viewportMenu.addEventListener('mouseleave', clearMenuHover);
document.addEventListener('click', closeViewportMenu);
document.addEventListener('keydown', closeViewportMenuOnEscape);
