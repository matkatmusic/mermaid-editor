import "../../../tests/replace-page-elements.ts";
import { test } from "node:test";
import assert from "node:assert/strict";

// Loaded here: a static import links the page elements before the first file replaces them.
const { getMenuItems } = await import("./viewport-menu-items.ts");

function validateEachMenuItemHasUniqueAction() {
    // Scenario: every menu item has its own action key, because the menu finds an item by its action.  Step: read the actions of all items.
    const menuItems = getMenuItems();
    const actions: string[] = [];
    for (const menuItem of menuItems)
        actions.push(menuItem.action);
    // Step: no action appears twice.
    const uniqueActions = new Set(actions);
    assert.equal(uniqueActions.size, actions.length);
}

function validateLastTwoMenuItemsAddStandaloneBlocks() {
    // Scenario: the last two items add a standalone block, and their action keys are the keys of their pictures.  Step: read the last two items.
    const menuItems = getMenuItems();
    const lastTwoMenuItems = menuItems.slice(-2);
    const lastTwoActions: string[] = [];
    for (const menuItem of lastTwoMenuItems)
        lastTwoActions.push(menuItem.action);
    // Step: they are the decision block and the static block.
    assert.deepEqual(lastTwoActions, ["add-standalone-decision", "add-standalone-static"]);
}

test("test_getMenuItems_gives_each_item_a_unique_action", validateEachMenuItemHasUniqueAction);
test("test_getMenuItems_ends_with_the_two_standalone_block_items", validateLastTwoMenuItemsAddStandaloneBlocks);
