import { outputBox, viewportMenu } from '../../app/dom.ts';
import { selectClickedNode } from '../../actions/edit/editorEvents.ts';
import { getSelectedNodeIds } from '../../actions/edit/editorMultiselect.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { DECISION_TO_BLOCK_REFUSAL, listDecisionToBlockArrows } from '../../model/editorGraphParseChecks.ts';
import { findViewEditRefusal } from '../../model/filteredRouteViewModel.ts';
import { VIEW_EDIT_BY_ACTION } from '../inspector/nodeInspectorActions.ts';
import { getNodeId } from './renderHelpers.ts';
import type { MenuContext, MenuItem } from './viewportMenuConditions.ts';
import { applyMenuHover, clearMenuHover, setOpenMenuContext } from './viewportMenuHover.ts';
import { getMenuItems } from './viewportMenuItems.ts';

function disableMenuButtonWhenViewRefuses(button: HTMLButtonElement, item: MenuItem, context: MenuContext) {
    const edit = VIEW_EDIT_BY_ACTION[item.action];
    if (!edit)
        return;
    if (context.selectedIds.length !== 1)
        return;
    const state = getState();
    const refusal = findViewEditRefusal(state.filteredRouteView, context.graph, edit, context.selectedIds[0]);
    if (!refusal)
        return;
    button.disabled = true;
    button.title = refusal;
}

function disableMenuButtonWhenResultBreaksRule(button: HTMLButtonElement, item: MenuItem, context: MenuContext) {
    // The view reason wins.
    if (button.disabled)
        return;
    const resultGraph = parseEditorGraph(item.buildSourceAfter(context)).graph;
    const isRuleBroken = listDecisionToBlockArrows(resultGraph).length > 0;
    if (!isRuleBroken)
        return;
    button.disabled = true;
    button.title = DECISION_TO_BLOCK_REFUSAL;
}

function createMenuButton(item: MenuItem, context: MenuContext) {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'menuitem';
    button.textContent = item.text;
    button.dataset.menuAction = item.action;
    disableMenuButtonWhenViewRefuses(button, item, context);
    disableMenuButtonWhenResultBreaksRule(button, item, context);
    return button;
}

// A right-click on an unselected block selects it. Other right-clicks keep the selection.
function selectBlockUnderCursor(event: MouseEvent) {
    const nodeEl = (event.target as HTMLElement).closest('g.node');
    if (!nodeEl)
        return true;
    const id = getNodeId(nodeEl);
    const selectedIdsBefore = getSelectedNodeIds();
    const wasSelected = selectedIdsBefore.includes(id);
    if (wasSelected)
        return true;
    selectClickedNode(event, true);
    const selectedIdsAfter = getSelectedNodeIds();
    return selectedIdsAfter.includes(id);
}

function collectSelectedIdsInGraph(graph: MenuContext['graph']) {
    const selectedIds: string[] = [];
    for (const id of getSelectedNodeIds()) {
        // A subgraph has no node here.
        const hasNode = graph.nodes.has(id);
        if (hasNode)
            selectedIds.push(id);
    }
    return selectedIds;
}

function buildShownMenuButtons(context: MenuContext) {
    const buttons: HTMLButtonElement[] = [];
    for (const item of getMenuItems()) {
        const isShown = item.isShown(context);
        if (isShown)
            buttons.push(createMenuButton(item, context));
    }
    return buttons;
}

function openViewportMenu(event: MouseEvent) {
    event.preventDefault();
    const isBlockReady = selectBlockUnderCursor(event);
    if (!isBlockReady)
        return;
    const graph = getEditorGraph();
    const selectedIds = collectSelectedIdsInGraph(graph);
    const context: MenuContext = { graph, selectedIds };
    setOpenMenuContext(context);
    clearMenuHover();
    viewportMenu.replaceChildren(...buildShownMenuButtons(context));
    viewportMenu.style.left = event.clientX + 'px';
    viewportMenu.style.top = event.clientY + 'px';
    viewportMenu.hidden = false;
}

function executeClickedMenuItem(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-menu-action]');
    if (!button)
        return;
    for (const item of getMenuItems()) {
        const isClickedItem = item.action === button.dataset.menuAction;
        if (isClickedItem)
            return item.run();
    }
    throw new Error('No menu item has the action ' + button.dataset.menuAction);
}

function closeViewportMenu() {
    viewportMenu.hidden = true;
    clearMenuHover();
}

function closeViewportMenuOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape')
        closeViewportMenu();
}

export function registerViewportMenuListeners() {
    outputBox.addEventListener('contextmenu', openViewportMenu);
    viewportMenu.addEventListener('click', executeClickedMenuItem);
    viewportMenu.addEventListener('mouseover', applyMenuHover);
    viewportMenu.addEventListener('mouseleave', clearMenuHover);
    document.addEventListener('click', closeViewportMenu);
    document.addEventListener('keydown', closeViewportMenuOnEscape);
}
