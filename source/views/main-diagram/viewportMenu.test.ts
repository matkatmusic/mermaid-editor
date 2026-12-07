import { test, mock, beforeEach } from "bun:test";
import assert from "node:assert/strict";

import { documentListeners, fakeDocument, fakeOutputBox, fakeViewportMenu, makeFakeContextMenuEvent, makeFakeMenuClickEvent, outputBoxListeners, viewportMenuListeners } from "./viewport-menu-test-fakes.ts";

let selectedNodeIds: string[] = [];
let clickedNodeSelections: string[] = [];
let ranActions: string[] = [];
let openMenuContexts: unknown[] = [];
let clearHoverCount = 0;
const fakeGraph = { nodes: new Set(["A", "B"]) };

mock.module("../../app/dom.ts", () => ({ outputBox: fakeOutputBox, viewportMenu: fakeViewportMenu }));
mock.module("../../app/state.ts", () => ({ state: { filteredRouteView: null } }));
mock.module("../../actions/edit/editorEvents.ts", () => ({
    selectClickedNode: (event: { nodeId: string }) => {
        clickedNodeSelections.push(event.nodeId); selectedNodeIds = [event.nodeId];
    },
}));
mock.module("../../actions/edit/editorMultiselect.ts", () => ({ getSelectedNodeIds: () => selectedNodeIds }));
mock.module("../../model/editorGraph.ts", () => ({ getEditorGraph: () => fakeGraph }));
mock.module("../../model/filtered-route-view-model.ts", () => ({ findViewEditRefusal: () => "" }));
mock.module("../inspector/nodeInspectorActions.ts", () => ({ VIEW_EDIT_BY_ACTION: {} }));
mock.module("./renderHelpers.ts", () => ({ getNodeId: (nodeEl: { id: string }) => nodeEl.id }));
mock.module("./viewportMenuHover.ts", () => ({
    clearMenuHover: () => {
        clearHoverCount++;
    },
    setOpenMenuContext: (context: unknown) => {
        openMenuContexts.push(context);
    },
    applyMenuHover: () => {},
}));
mock.module("./viewportMenuItems.ts", () => ({
    getMenuItems: () => [
        { action: "shownAction", text: "Shown", isShown: () => true, run: () => {
            ranActions.push("shownAction");
        } },
        { action: "hiddenAction", text: "Hidden", isShown: () => false, run: () => {
            ranActions.push("hiddenAction");
        } },
    ],
}));

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.document = fakeDocument;

const { registerViewportMenuListeners } = await import("./viewportMenu.ts");
registerViewportMenuListeners();

beforeEach(() => {
    fakeViewportMenu.hidden = true;
    fakeViewportMenu.children = [];
    selectedNodeIds = [];
    clickedNodeSelections = [];
    ranActions = [];
    openMenuContexts = [];
    clearHoverCount = 0;
});

test("test_right_click_on_empty_space_shows_a_button_for_each_shown_item_only", () => {
    // Scenario: a right-click on empty space opens the menu with buttons for the shown items.  Step: right-click on empty space.
    outputBoxListeners.contextmenu(makeFakeContextMenuEvent(null));
    // Step: the menu is visible.
    assert.equal(fakeViewportMenu.hidden, false);
    // Step: only the shown item has a button, with its text and action.
    assert.equal(fakeViewportMenu.children.length, 1);
    assert.equal(fakeViewportMenu.children[0].textContent, "Shown");
    assert.equal(fakeViewportMenu.children[0].dataset.menuAction, "shownAction");
});

test("test_right_click_puts_the_menu_at_the_cursor", () => {
    // Scenario: the menu opens where the mouse pointer is.  Step: right-click at x 40 and y 70.
    outputBoxListeners.contextmenu(makeFakeContextMenuEvent(null));
    // Step: the menu left and top match the pointer.
    assert.equal(fakeViewportMenu.style.left, "40px");
    assert.equal(fakeViewportMenu.style.top, "70px");
});

test("test_right_click_on_an_unselected_block_selects_that_block", () => {
    // Scenario: a right-click on an unselected block selects it, then opens the menu with that block in the context.  Step: no block is selected, then right-click block A.
    outputBoxListeners.contextmenu(makeFakeContextMenuEvent("A"));
    // Step: block A is selected.
    assert.deepEqual(clickedNodeSelections, ["A"]);
    // Step: the open menu context holds block A.
    assert.deepEqual((openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A"]);
});

test("test_right_click_on_a_selected_block_keeps_the_selection", () => {
    // Scenario: a right-click on a selected block does not select again.  Step: blocks A and B are selected, then right-click block A.
    selectedNodeIds = ["A", "B"];
    outputBoxListeners.contextmenu(makeFakeContextMenuEvent("A"));
    // Step: no new selection happens and the context holds both blocks.
    assert.deepEqual(clickedNodeSelections, []);
    assert.deepEqual((openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A", "B"]);
});

test("test_selected_subgraph_is_not_in_the_menu_context", () => {
    // Scenario: a selected id that is not a node in the graph (a subgraph) stays out of the context.  Step: block A and a subgraph id are selected, then right-click empty space.
    selectedNodeIds = ["A", "SUBGRAPH"];
    outputBoxListeners.contextmenu(makeFakeContextMenuEvent(null));
    // Step: the context holds block A only.
    assert.deepEqual((openMenuContexts[0] as { selectedIds: string[] }).selectedIds, ["A"]);
});

test("test_click_on_a_menu_button_runs_the_item_with_that_action", () => {
    // Scenario: a click on a menu button runs the item of that button.  Step: click the button of the shown action.
    viewportMenuListeners.click(makeFakeMenuClickEvent("shownAction"));
    // Step: only that item ran.
    assert.deepEqual(ranActions, ["shownAction"]);
});

test("test_click_outside_a_menu_button_runs_nothing", () => {
    // Scenario: a click on the menu but not on a button runs no item.  Step: click with no button under the pointer.
    viewportMenuListeners.click(makeFakeMenuClickEvent(null));
    // Step: no item ran.
    assert.deepEqual(ranActions, []);
});

test("test_click_on_a_button_with_an_unknown_action_throws", () => {
    // Scenario: a button whose action is in no item is a fault and throws.  Step: click a button with an unknown action; the click throws.
    assert.throws(() => viewportMenuListeners.click(makeFakeMenuClickEvent("unknownAction")), /No menu item has the action unknownAction/);
});

test("test_escape_key_hides_the_menu_and_clears_the_hover", () => {
    // Scenario: the Escape key closes the menu.  Step: the menu is shown, then Escape is pressed.
    fakeViewportMenu.hidden = false;
    documentListeners.keydown({ key: "Escape" });
    // Step: the menu is hidden and the hover is cleared.
    assert.equal(fakeViewportMenu.hidden, true);
    assert.equal(clearHoverCount, 1);
});

test("test_other_key_leaves_the_menu_open", () => {
    // Scenario: a key other than Escape does not close the menu.  Step: the menu is shown, then the letter a is pressed.
    fakeViewportMenu.hidden = false;
    documentListeners.keydown({ key: "a" });
    // Step: the menu stays shown.
    assert.equal(fakeViewportMenu.hidden, false);
});

test("test_click_on_the_page_hides_the_menu", () => {
    // Scenario: a click anywhere on the page closes the menu.  Step: the menu is shown, then the page is clicked.
    fakeViewportMenu.hidden = false;
    documentListeners.click({});
    // Step: the menu is hidden.
    assert.equal(fakeViewportMenu.hidden, true);
});
