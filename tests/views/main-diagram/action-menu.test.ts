import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
// import { clickActionMenuItem, readActionMenuTexts, rightClickEmptySpaceWithMouse, triggerRightClickOnNodeWithMouse } from "../../action-menu-helpers.ts";
import { readActionMenuTexts, triggerRightClickOnEmptySpaceWithMouse, triggerRightClickOnNodeWithMouse } from "../../action-menu-helpers.ts";
import { ACTION_MENU_SOURCE as SOURCE, ADD_BLOCKS, loadSourceIntoEditor } from "./action-menu-source-helpers.ts";

async function assertMenuOfStaticBlockListsInsertAndRemoveItems() {
    await loadSourceIntoEditor(SOURCE);
    await triggerRightClickOnNodeWithMouse("B_TWO");
    assert.deepEqual(await readActionMenuTexts(), [
        // "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Decision After", "Insert Block Before", "Insert Block After",
        "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Decision After", "Insert Block Before", "Add Leading Block", "Insert Block After",
        "Remove and disconnect", "Remove & delink", ...ADD_BLOCKS,
    ]);
}

async function assertMenuOfDecisionListsChoiceItemsAndHasNoInsertAfter() {
    await loadSourceIntoEditor(SOURCE);
    await triggerRightClickOnNodeWithMouse("Q_ASK");
    assert.deepEqual(await readActionMenuTexts(), [
        // "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Block Before", "Add Choice", "Remove Choices",
        "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Block Before", "Add Leading Block", "Add Choice", "Remove Choices",
        "Remove and disconnect", "Remove & delink", ...ADD_BLOCKS,
    ]);
}

async function assertMenuOfChoiceHasAddBlockAfterAndNoRemoveBlockItem() {
    await loadSourceIntoEditor(SOURCE);
    await triggerRightClickOnNodeWithMouse("Q_CHOICE_ASK_YES");
    assert.deepEqual(await readActionMenuTexts(), ["Insert Decision After", "Insert Block After", "Remove Choice", "Add Block After", ...ADD_BLOCKS]);
}

async function assertMenuOfEmptySpaceWithNoSelectionListsOnlyTwoAddItems() {
    await loadSourceIntoEditor(SOURCE);
    await triggerRightClickOnEmptySpaceWithMouse();
    assert.deepEqual(await readActionMenuTexts(), ADD_BLOCKS);
}

async function assertMenuOfTwoLinkedBlocksListsRemoveAndSwapAndHasNoLink() {
    await loadSourceIntoEditor(SOURCE);
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_TWO", Modifier.Meta);
    await triggerRightClickOnNodeWithMouse("B_TWO");
    assert.deepEqual(await readActionMenuTexts(), ["Remove and disconnect", "Remove & delink", "Swap", ...ADD_BLOCKS]);
}

async function assertMenuOfTwoUnlinkedBlocksListsLink() {
    await loadSourceIntoEditor(SOURCE);
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_THREE", Modifier.Meta);
    await triggerRightClickOnNodeWithMouse("B_THREE");
    assert.ok((await readActionMenuTexts()).includes("Link"));
}

async function assertMenuOfThreeBlocksInChainListsSplitOffAndRemoveAndDelink() {
    await loadSourceIntoEditor(SOURCE);
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_TWO", Modifier.Meta);
    await dispatchMouseClickOnNode("B_THREE", Modifier.Meta);
    await triggerRightClickOnNodeWithMouse("B_TWO");
    const texts = await readActionMenuTexts();
    assert.ok(texts.includes("Split Off"));
    assert.ok(texts.includes("Remove & delink"));
}

function registerActionMenuTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_menu_of_a_static_block_lists_the_insert_and_remove_items", assertMenuOfStaticBlockListsInsertAndRemoveItems);
    test("test_the_menu_of_a_decision_lists_the_choice_items_and_has_no_insert_after", assertMenuOfDecisionListsChoiceItemsAndHasNoInsertAfter);
    test("test_the_menu_of_a_choice_has_add_block_after_and_no_remove_block_item", assertMenuOfChoiceHasAddBlockAfterAndNoRemoveBlockItem);
    test("test_the_menu_of_empty_space_with_no_selection_lists_only_the_two_add_items", assertMenuOfEmptySpaceWithNoSelectionListsOnlyTwoAddItems);
    test("test_the_menu_of_two_linked_blocks_lists_remove_and_swap_and_has_no_link", assertMenuOfTwoLinkedBlocksListsRemoveAndSwapAndHasNoLink);
    test("test_the_menu_of_two_blocks_with_no_arrow_between_them_lists_link", assertMenuOfTwoUnlinkedBlocksListsLink);
    test("test_the_menu_of_three_blocks_in_a_chain_lists_split_off_and_splice_between", assertMenuOfThreeBlocksInChainListsSplitOffAndRemoveAndDelink);
}

describe("action menu", registerActionMenuTests);
