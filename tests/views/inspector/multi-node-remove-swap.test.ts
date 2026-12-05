import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";
import { isActionMenuItemShown } from "../../action-menu-helpers.ts";
import { dispatchClickAndWaitForEditorAction, readArrows, readGraphValues, selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

async function assertRemoveButtonRemovesSelectedBlocksAndConnectsParentToChild(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_TWO", "B_THREE");
    // await clickAndWait("#multiNodeButtons button[data-action='remove']");
    await triggerInspectorAction("remove");
    assert.deepEqual(await readGraphValues("!!node", ["B_TWO", "B_THREE"]), [false, false]);
    assert.ok((await readArrows()).includes("B_ONE --> B_FOUR"));
}

async function assertDisconnectButtonRemovesSelectedBlocksAndAddsNoArrow(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_TWO", "B_THREE");
    // await clickAndWait("#multiNodeButtons button[data-action='remove-disconnect-child']");
    await triggerInspectorAction("remove-disconnect-child");
    assert.deepEqual(await readGraphValues("!!node", ["B_TWO", "B_THREE"]), [false, false]);
    assert.ok(!(await readArrows()).includes("B_ONE --> B_FOUR"));
}

async function assertSwapItemShowsForTwoStaticBlocks(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    assert.equal(await isActionMenuItemShown("swap-nodes"), true);
}

async function assertSwapItemIsHiddenForThreeStaticBlocks(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
}

async function assertSwapItemIsHiddenForABlockAndADecision(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "Q_A");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
}

async function assertSwapItemIsHiddenForTwoStaticBlocksWithNoArrows(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_LONE", "B_SPARE");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
}

async function assertSwapItemSwapsPlacesOfTwoBlocksAndKeepsSelection(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_TWO", "B_THREE");
    // await clickAndWait("#multiSwapBtn");
    await triggerInspectorAction("swap-nodes");
    assert.deepEqual((await readArrows()).slice(0, 3), ["B_ONE --> B_THREE", "B_THREE --> B_TWO", "B_TWO --> B_FOUR"]);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_TWO\nB_THREE");
}

async function assertOneUndoTakesSwapBack(): Promise<void> {
    await selectNodesAfterLoadingFixtureDiagram("B_TWO", "B_THREE");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiSwapBtn");
    await triggerInspectorAction("swap-nodes");
    await dispatchClickAndWaitForEditorAction("#editorUndoBtn");
    assert.deepEqual(await readArrows(), arrowsBefore);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_the_remove_button_removes_the_selected_blocks_and_connects_parent_to_child", assertRemoveButtonRemovesSelectedBlocksAndConnectsParentToChild);
    test("test_the_disconnect_button_removes_the_selected_blocks_and_adds_no_arrow", assertDisconnectButtonRemovesSelectedBlocksAndAddsNoArrow);
    test("test_the_swap_item_shows_for_two_static_blocks", assertSwapItemShowsForTwoStaticBlocks);
    test("test_the_swap_item_is_hidden_for_three_static_blocks", assertSwapItemIsHiddenForThreeStaticBlocks);
    test("test_the_swap_item_is_hidden_for_a_block_and_a_decision", assertSwapItemIsHiddenForABlockAndADecision);
    test("test_the_swap_item_is_hidden_for_two_static_blocks_with_no_arrows", assertSwapItemIsHiddenForTwoStaticBlocksWithNoArrows);
    test("test_the_swap_item_swaps_the_places_of_the_two_blocks_and_keeps_the_selection", assertSwapItemSwapsPlacesOfTwoBlocksAndKeepsSelection);
    test("test_one_undo_takes_a_swap_back", assertOneUndoTakesSwapBack);
}

if (import.meta.main) {
    main();
}
