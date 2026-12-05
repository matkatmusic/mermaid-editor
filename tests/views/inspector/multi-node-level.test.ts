import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { selectMultiNodeLevel, readGraphValues, readHistoryLength, selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

async function assertALevelGoesToEverySelectedBlock() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    await selectMultiNodeLevel("3");
    assert.deepEqual(await readGraphValues("node.level", ["B_ONE", "B_TWO", "B_THREE", "B_FOUR"]), [3, 3, 3, null]);
}

async function assertALevelForThreeBlocksIsOneUndoStep() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    const lengthBefore = await readHistoryLength();
    await selectMultiNodeLevel("3");
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertALevelForThreeBlocksSavesTheFileOneTime() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    await executeExpression("window.saveCount = 0; window.realFetch ??= window.fetch; window.fetch = (url, options) => { if (options?.method === 'PUT') window.saveCount += 1; return window.realFetch(url, options); }");
    await selectMultiNodeLevel("3");
    assert.equal(await executeExpression("window.saveCount"), 1);
}

async function assertThePanelKeepsTheSelectionAndShowsTheNewLevelAfterAChange() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("4");
    assert.deepEqual(await executeExpression("[document.getElementById('multiNodeInspector').hidden, document.getElementById('multiNodeIdList').value, document.getElementById('multiNodeLevelSelect').value]"), [false, "B_ONE\nB_TWO", "4"]);
}

async function assertTheLevelPickerIsEmptyForBlocksWithDifferentLevels() {
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("2");
    await dispatchMouseClickOnNode("B_THREE", Modifier.Meta);
    assert.equal(await executeExpression("document.getElementById('multiNodeLevelSelect').selectedIndex"), -1);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_level_goes_to_every_selected_block", assertALevelGoesToEverySelectedBlock);
    test("test_a_level_for_three_blocks_is_one_undo_step", assertALevelForThreeBlocksIsOneUndoStep);
    test("test_a_level_for_three_blocks_saves_the_file_one_time", assertALevelForThreeBlocksSavesTheFileOneTime);
    test("test_the_panel_keeps_the_selection_and_shows_the_new_level_after_a_change", assertThePanelKeepsTheSelectionAndShowsTheNewLevelAfterAChange);
    test("test_the_level_picker_is_empty_for_blocks_with_different_levels", assertTheLevelPickerIsEmptyForBlocksWithDifferentLevels);
}

if (import.meta.main) {
    main();
}
