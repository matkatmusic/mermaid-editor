import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browserHarness.ts";
import { executeExpression, waitForExpression } from "./cdp.ts";
import { dispatchMouseClickOnNode } from "./realInput.ts";
import { getActionMenuSource, getAddBlocks, loadSourceIntoEditor } from "./views/main-diagram/actionMenuSourceHelpers.ts";
import {
    dispatchClickOnActionMenuItemByText,
    dispatchClickOnActionMenuItemByAction,
    closeActionMenu,
    moveMouseOntoActionMenuItem,
    isActionMenuItemDisabled,
    isActionMenuItemShown,
    moveMouseAwayFromActionMenu,
    openActionMenuOnSelection,
    readActionMenuItemState,
    readActionMenuTexts,
    readFirstSelectedNodeId,
    triggerRightClickOnEmptySpaceWithMouse,
    triggerRightClickOnNodeWithMouse,
} from "./actionMenuHelpers.ts";

async function assertRightClickOnBlockOpensMenu() {
    // Right-click the block B_TWO and read the menu items.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    assert.ok((await readActionMenuTexts()).includes("Remove and disconnect"));
}

async function assertRightClickOnEmptySpaceOpensMenuWithOnlyAddItems() {
    // Right-click empty space with no selection and read the menu items.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnEmptySpaceWithMouse();
    assert.deepEqual(await readActionMenuTexts(), getAddBlocks());
}

async function assertFirstSelectedNodeIdIsClickedBlock() {
    // Click the block B_ONE, then read the first selected block.
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_ONE");
    assert.equal(await readFirstSelectedNodeId(), "B_ONE");
}

async function assertOpeningMenuOnSelectionKeepsSelection() {
    // Click the block B_TWO, open the menu on the selection, and read the first selected block.
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_TWO");
    await openActionMenuOnSelection();
    assert.equal(await readFirstSelectedNodeId(), "B_TWO");
}

async function assertClosingMenuLeavesNoVisibleItem() {
    // Open the menu on B_TWO, close it, and read whether the menu is hidden.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await closeActionMenu();
    assert.equal(await executeExpression<boolean>("document.getElementById('viewportMenu').hidden"), true);
}

async function assertClickingMenuItemByTextRunsItsEdit() {
    // Open the menu on B_TWO, click Insert Block After, and read the source.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Insert Block After");
    assert.ok((await executeExpression<string>("codeBox.value")).includes("B_TWO --> B_NEW"));
}

async function assertClickingMenuItemByActionKeyRunsItsEdit() {
    // Open the menu on B_TWO, click the insert-static-after item, and read the source.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByAction("insert-static-after");
    assert.ok((await executeExpression<string>("codeBox.value")).includes("B_TWO --> B_NEW"));
}

async function assertHoveringMenuItemShowsPictureBox() {
    // Open the menu on B_TWO, hover the insert-static-after item, and read whether the picture box is shown.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden");
}

async function assertItemStateOfMissingActionIsNull() {
    // Open the menu on B_TWO and read the state of an action key that no item has.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    assert.equal(await readActionMenuItemState("no-such-action"), null);
}

async function assertItemInMenuOfStaticBlockIsShown() {
    // Select the block B_TWO and ask whether the insert-static-after item is shown.
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_TWO");
    assert.equal(await isActionMenuItemShown("insert-static-after"), true);
}

async function assertItemInMenuOfStaticBlockIsNotGreyInNormalView() {
    // Select the block B_TWO and ask whether the insert-static-after item is grey.
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_TWO");
    assert.equal(await isActionMenuItemDisabled("insert-static-after"), false);
}

async function assertMovingMouseAwayFromMenuKeepsMenuOpen() {
    // Open the menu on B_TWO, move the mouse to the corner, and read the menu items.
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await moveMouseAwayFromActionMenu();
    assert.ok((await readActionMenuTexts()).length > 0);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_right_click_on_a_block_opens_the_menu", assertRightClickOnBlockOpensMenu);
    test("test_right_click_on_empty_space_opens_the_menu_with_only_the_add_items", assertRightClickOnEmptySpaceOpensMenuWithOnlyAddItems);
    test("test_the_first_selected_node_id_is_the_clicked_block", assertFirstSelectedNodeIdIsClickedBlock);
    test("test_opening_the_menu_on_the_selection_keeps_the_selection", assertOpeningMenuOnSelectionKeepsSelection);
    test("test_closing_the_menu_leaves_no_visible_item", assertClosingMenuLeavesNoVisibleItem);
    test("test_clicking_a_menu_item_by_text_runs_its_edit", assertClickingMenuItemByTextRunsItsEdit);
    test("test_clicking_a_menu_item_by_action_key_runs_its_edit", assertClickingMenuItemByActionKeyRunsItsEdit);
    test("test_hovering_a_menu_item_shows_the_picture_box", assertHoveringMenuItemShowsPictureBox);
    test("test_the_item_state_of_a_missing_action_is_null", assertItemStateOfMissingActionIsNull);
    test("test_an_item_in_the_menu_of_a_static_block_is_shown", assertItemInMenuOfStaticBlockIsShown);
    test("test_an_item_in_the_menu_of_a_static_block_is_not_grey_in_the_normal_view", assertItemInMenuOfStaticBlockIsNotGreyInNormalView);
    test("test_moving_the_mouse_away_from_the_menu_keeps_the_menu_open", assertMovingMouseAwayFromMenuKeepsMenuOpen);
}

if (import.meta.main) {
    main();
}
