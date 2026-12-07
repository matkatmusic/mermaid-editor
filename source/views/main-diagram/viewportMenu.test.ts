import { test, mock, beforeAll, beforeEach } from "bun:test";
import assert from "node:assert/strict";

import { documentListeners, fakeDocument, fakeOutputBox, fakeViewportMenu, createFakeContextMenuEvent, createFakeMenuClickEvent, outputBoxListeners, viewportMenuListeners } from "./viewportMenuTestFakes.ts";

class MenuTestMemory {
    private static instance: MenuTestMemory | null = null;
    public selectedNodeIds: string[] = [];
    public clickedNodeSelections: string[] = [];
    public ranActions: string[] = [];
    public openMenuContexts: unknown[] = [];
    public clearHoverCount = 0;
    public readonly fakeGraph = { nodes: new Set(["A", "B"]) };

    private constructor() {}

    public static getInstance(): MenuTestMemory {
        if (MenuTestMemory.instance === null) {
            MenuTestMemory.instance = new MenuTestMemory();
        }
        return MenuTestMemory.instance;
    }

    public static resetInstance(): void {
        MenuTestMemory.instance = null;
    }
}

function createFakeDomModule() {
    return { outputBox: fakeOutputBox, viewportMenu: fakeViewportMenu };
}

function createFakeStateModule() {
    return { state: { filteredRouteView: null } };
}

function selectFakeClickedNode(event: { nodeId: string }) {
    const memory = MenuTestMemory.getInstance();
    memory.clickedNodeSelections.push(event.nodeId);
    memory.selectedNodeIds = [event.nodeId];
}

function createFakeEditorEventsModule() {
    return { selectClickedNode: selectFakeClickedNode };
}

function getFakeSelectedNodeIds() {
    return MenuTestMemory.getInstance().selectedNodeIds;
}

function createFakeEditorMultiselectModule() {
    return { getSelectedNodeIds: getFakeSelectedNodeIds };
}

function getFakeEditorGraph() {
    return MenuTestMemory.getInstance().fakeGraph;
}

function createFakeEditorGraphModule() {
    return { getEditorGraph: getFakeEditorGraph };
}

function findFakeViewEditRefusal() {
    return "";
}

function createFakeFilteredRouteViewModelModule() {
    return { findViewEditRefusal: findFakeViewEditRefusal };
}

function createFakeNodeInspectorActionsModule() {
    return { VIEW_EDIT_BY_ACTION: {} };
}

function getFakeNodeId(nodeEl: { id: string }) {
    return nodeEl.id;
}

function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

function clearFakeMenuHover() {
    MenuTestMemory.getInstance().clearHoverCount++;
}

function setFakeOpenMenuContext(context: unknown) {
    MenuTestMemory.getInstance().openMenuContexts.push(context);
}

function applyFakeMenuHover() {}

function createFakeViewportMenuHoverModule() {
    return { clearMenuHover: clearFakeMenuHover, setOpenMenuContext: setFakeOpenMenuContext, applyMenuHover: applyFakeMenuHover };
}

function isFakeItemShown() {
    return true;
}

function isFakeItemHidden() {
    return false;
}

function runShownFakeAction() {
    MenuTestMemory.getInstance().ranActions.push("shownAction");
}

function runHiddenFakeAction() {
    MenuTestMemory.getInstance().ranActions.push("hiddenAction");
}

function getFakeMenuItems() {
    return [
        { action: "shownAction", text: "Shown", isShown: isFakeItemShown, run: runShownFakeAction },
        { action: "hiddenAction", text: "Hidden", isShown: isFakeItemHidden, run: runHiddenFakeAction },
    ];
}

function createFakeViewportMenuItemsModule() {
    return { getMenuItems: getFakeMenuItems };
}

function installFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../app/state.ts", createFakeStateModule);
    mock.module("../../actions/edit/editorEvents.ts", createFakeEditorEventsModule);
    mock.module("../../actions/edit/editorMultiselect.ts", createFakeEditorMultiselectModule);
    mock.module("../../model/editorGraph.ts", createFakeEditorGraphModule);
    mock.module("../../model/filteredRouteViewModel.ts", createFakeFilteredRouteViewModelModule);
    mock.module("../inspector/nodeInspectorActions.ts", createFakeNodeInspectorActionsModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    mock.module("./viewportMenuHover.ts", createFakeViewportMenuHoverModule);
    mock.module("./viewportMenuItems.ts", createFakeViewportMenuItemsModule);
}

async function registerMenuListenersWithFakes() {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.document = fakeDocument;
    const { registerViewportMenuListeners } = await import("./viewportMenu.ts");
    registerViewportMenuListeners();
}

function resetMenuTestState() {
    fakeViewportMenu.hidden = true;
    fakeViewportMenu.children = [];
    MenuTestMemory.resetInstance();
}

function main() {
    installFakeModules();
    beforeAll(registerMenuListenersWithFakes);
    beforeEach(resetMenuTestState);
}

function assertRightClickOnEmptySpaceShowsAButtonForEachShownItemOnly() {
    // Scenario: a right-click on empty space opens the menu with buttons for the shown items.  Step: right-click on empty space.
    outputBoxListeners.contextmenu(createFakeContextMenuEvent(null));
    // Step: the menu is visible.
    assert.equal(fakeViewportMenu.hidden, false);
    // Step: only the shown item has a button, with its text and action.
    assert.equal(fakeViewportMenu.children.length, 1);
    assert.equal(fakeViewportMenu.children[0].textContent, "Shown");
    assert.equal(fakeViewportMenu.children[0].dataset.menuAction, "shownAction");
}

function assertRightClickPutsTheMenuAtTheCursor() {
    // Scenario: the menu opens where the mouse pointer is.  Step: right-click at x 40 and y 70.
    outputBoxListeners.contextmenu(createFakeContextMenuEvent(null));
    // Step: the menu left and top match the pointer.
    assert.equal(fakeViewportMenu.style.left, "40px");
    assert.equal(fakeViewportMenu.style.top, "70px");
}

function assertRightClickOnAnUnselectedBlockSelectsThatBlock() {
    // Scenario: a right-click on an unselected block selects it, then opens the menu with it in the context.  Step: no block is selected, then right-click block A.
    const memory = MenuTestMemory.getInstance();
    outputBoxListeners.contextmenu(createFakeContextMenuEvent("A"));
    // Step: block A is selected.
    assert.deepEqual(memory.clickedNodeSelections, ["A"]);
    // Step: the open menu context holds block A.
    assert.deepEqual((memory.openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A"]);
}

function assertRightClickOnASelectedBlockKeepsTheSelection() {
    // Scenario: a right-click on a selected block does not select again.  Step: blocks A and B are selected, then right-click block A.
    const memory = MenuTestMemory.getInstance();
    memory.selectedNodeIds = ["A", "B"];
    outputBoxListeners.contextmenu(createFakeContextMenuEvent("A"));
    // Step: no new selection happens and the context holds both blocks.
    assert.deepEqual(memory.clickedNodeSelections, []);
    assert.deepEqual((memory.openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A", "B"]);
}

function assertSelectedSubgraphIsNotInTheMenuContext() {
    // Scenario: a selected id with no node in the graph (a subgraph) stays out of the context.  Step: block A and a subgraph id are selected, then right-click empty space.
    const memory = MenuTestMemory.getInstance();
    memory.selectedNodeIds = ["A", "SUBGRAPH"];
    outputBoxListeners.contextmenu(createFakeContextMenuEvent(null));
    // Step: the context holds block A only.
    assert.deepEqual((memory.openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A"]);
}

function assertClickOnAMenuButtonRunsTheItemWithThatAction() {
    // Scenario: a click on a menu button runs the item of that button.  Step: click the button of the shown action.
    viewportMenuListeners.click(createFakeMenuClickEvent("shownAction"));
    // Step: only that item ran.
    assert.deepEqual(MenuTestMemory.getInstance().ranActions, ["shownAction"]);
}

function assertClickOutsideAMenuButtonRunsNothing() {
    // Scenario: a click on the menu but not on a button runs no item.  Step: click with no button under the pointer.
    viewportMenuListeners.click(createFakeMenuClickEvent(null));
    // Step: no item ran.
    assert.deepEqual(MenuTestMemory.getInstance().ranActions, []);
}

function clickButtonWithUnknownAction() {
    viewportMenuListeners.click(createFakeMenuClickEvent("unknownAction"));
}

function assertClickOnAButtonWithAnUnknownActionThrows() {
    // Scenario: a button whose action is in no item is a fault and throws.  Step: click a button with an unknown action; the click throws.
    assert.throws(clickButtonWithUnknownAction, /No menu item has the action unknownAction/);
}

function assertEscapeKeyHidesTheMenuAndClearsTheHover() {
    // Scenario: the Escape key closes the menu.  Step: the menu is shown, then Escape is pressed.
    fakeViewportMenu.hidden = false;
    documentListeners.keydown({ key: "Escape" });
    // Step: the menu is hidden and the hover is cleared.
    assert.equal(fakeViewportMenu.hidden, true);
    assert.equal(MenuTestMemory.getInstance().clearHoverCount, 1);
}

function assertOtherKeyLeavesTheMenuOpen() {
    // Scenario: a key other than Escape does not close the menu.  Step: the menu is shown, then the letter a is pressed.
    fakeViewportMenu.hidden = false;
    documentListeners.keydown({ key: "a" });
    // Step: the menu stays shown.
    assert.equal(fakeViewportMenu.hidden, false);
}

function assertClickOnThePageHidesTheMenu() {
    // Scenario: a click anywhere on the page closes the menu.  Step: the menu is shown, then the page is clicked.
    fakeViewportMenu.hidden = false;
    documentListeners.click({});
    // Step: the menu is hidden.
    assert.equal(fakeViewportMenu.hidden, true);
}

test("test_right_click_on_empty_space_shows_a_button_for_each_shown_item_only", assertRightClickOnEmptySpaceShowsAButtonForEachShownItemOnly);
test("test_right_click_puts_the_menu_at_the_cursor", assertRightClickPutsTheMenuAtTheCursor);
test("test_right_click_on_an_unselected_block_selects_that_block", assertRightClickOnAnUnselectedBlockSelectsThatBlock);
test("test_right_click_on_a_selected_block_keeps_the_selection", assertRightClickOnASelectedBlockKeepsTheSelection);
test("test_selected_subgraph_is_not_in_the_menu_context", assertSelectedSubgraphIsNotInTheMenuContext);
test("test_click_on_a_menu_button_runs_the_item_with_that_action", assertClickOnAMenuButtonRunsTheItemWithThatAction);
test("test_click_outside_a_menu_button_runs_nothing", assertClickOutsideAMenuButtonRunsNothing);
test("test_click_on_a_button_with_an_unknown_action_throws", assertClickOnAButtonWithAnUnknownActionThrows);
test("test_escape_key_hides_the_menu_and_clears_the_hover", assertEscapeKeyHidesTheMenuAndClearsTheHover);
test("test_other_key_leaves_the_menu_open", assertOtherKeyLeavesTheMenuOpen);
test("test_click_on_the_page_hides_the_menu", assertClickOnThePageHidesTheMenu);

if (import.meta.main) {
    main();
}
