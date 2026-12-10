import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../realInput.ts";
import { readActionMenuTexts, triggerRightClickOnEmptySpaceWithMouse, triggerRightClickOnNodeWithMouse } from "../../actionMenuHelpers.ts";
import { getActionMenuSource, readSelectedIds, loadSourceIntoEditor } from "./actionMenuSourceHelpers.ts";

async function assertMenuHidesRemoveItemsWhenAChoiceIsOneOfTheSelectedBlocks() {
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_THREE");
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_YES", Modifier.Meta);
    await triggerRightClickOnNodeWithMouse("B_THREE");
    const texts = await readActionMenuTexts();
    assert.equal(texts.includes("Remove & delink"), false);
    assert.equal(texts.includes("Remove and disconnect"), false);
}

async function assertRightClickOnUnselectedBlockSelectsThatBlock() {
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_ONE");
    await triggerRightClickOnNodeWithMouse("B_THREE");
    assert.deepEqual(await readSelectedIds(), ["B_THREE"]);
}

async function assertRightClickOnOneOfSeveralSelectedBlocksKeepsTheSelection() {
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_ONE");
    await dispatchMouseClickOnNode("B_THREE", Modifier.Meta);
    await triggerRightClickOnNodeWithMouse("B_ONE");
    assert.deepEqual((await readSelectedIds()).sort(), ["B_ONE", "B_THREE"]);
}

async function assertRightClickOnEmptySpaceKeepsTheSelection() {
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_ONE");
    await triggerRightClickOnEmptySpaceWithMouse();
    assert.deepEqual(await readSelectedIds(), ["B_ONE"]);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_the_menu_hides_remove_items_when_a_choice_is_one_of_the_selected_blocks", assertMenuHidesRemoveItemsWhenAChoiceIsOneOfTheSelectedBlocks);
    test("test_a_right_click_on_a_block_that_is_not_selected_selects_that_block", assertRightClickOnUnselectedBlockSelectsThatBlock);
    test("test_a_right_click_on_one_of_several_selected_blocks_keeps_the_selection", assertRightClickOnOneOfSeveralSelectedBlocksKeepsTheSelection);
    test("test_a_right_click_on_empty_space_keeps_the_selection", assertRightClickOnEmptySpaceKeepsTheSelection);
}

if (import.meta.main) {
    main();
}
