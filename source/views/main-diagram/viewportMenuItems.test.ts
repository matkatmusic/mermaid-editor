import "../../../tests/replacePageElements.ts";
import { test } from "node:test";
import assert from "node:assert/strict";

async function loadMenuItems() {
    // Loaded here: a static import links the page elements before the first file replaces them.
    const { getMenuItems } = await import("./viewportMenuItems.ts");
    return getMenuItems();
}

async function validateEachMenuItemHasUniqueAction() {
    // Scenario: every menu item has its own action key.  Step: read the actions of all items.
    const menuItems = await loadMenuItems();
    const actions: string[] = [];
    for (const menuItem of menuItems)
        actions.push(menuItem.action);
    // Step: no action appears twice.
    const uniqueActions = new Set(actions);
    assert.equal(uniqueActions.size, actions.length);
}

async function validateLastTwoMenuItemsAddStandaloneBlocks() {
    // Scenario: the last two items add standalone blocks, with the keys of their pictures as actions.
    const menuItems = await loadMenuItems();
    const lastTwoMenuItems = menuItems.slice(-2);
    const lastTwoActions: string[] = [];
    for (const menuItem of lastTwoMenuItems)
        lastTwoActions.push(menuItem.action);
    // Step: they are the decision block and the static block.
    assert.deepEqual(lastTwoActions, ["add-standalone-decision", "add-standalone-static"]);
}

test("test_getMenuItems_gives_each_item_a_unique_action", validateEachMenuItemHasUniqueAction);
test("test_getMenuItems_ends_with_the_two_standalone_block_items", validateLastTwoMenuItemsAddStandaloneBlocks);
