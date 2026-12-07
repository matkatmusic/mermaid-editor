import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { selectMultiNodeLevel, readGraphValues, readHistoryLength, selectNodesAfterLoadingFixtureDiagram } from "../../../tests/views/inspector/multi-node-actions-helpers.ts";

async function test_apply_node_edits_as_one_step_makes_one_undo_step_for_three_blocks(): Promise<void> {
    // Scenario: one level choice for three selected blocks adds one history entry.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    const lengthBefore = await readHistoryLength();
    await selectMultiNodeLevel("3");
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function test_apply_node_edits_as_one_step_edits_every_selected_block(): Promise<void> {
    // Scenario: every selected block gets the edit, and an unselected block does not.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO", "B_THREE");
    await selectMultiNodeLevel("3");
    assert.deepEqual(await readGraphValues("node.level", ["B_ONE", "B_TWO", "B_THREE", "B_FOUR"]), [3, 3, 3, null]);
}

async function test_apply_node_edits_as_one_step_stops_collecting_edits_when_done(): Promise<void> {
    // Scenario: the collecting flag is off after the last queued step runs.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("4");
    assert.equal(await executeExpression("state.isCollectingEdits"), false);
}

async function test_apply_source_and_keep_selection_keeps_the_panel_blocks(): Promise<void> {
    // Scenario: after the change the multi-node panel still lists both selected blocks.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("4");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_ONE\nB_TWO");
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_apply_node_edits_as_one_step_makes_one_undo_step_for_three_blocks", test_apply_node_edits_as_one_step_makes_one_undo_step_for_three_blocks);
    test("test_apply_node_edits_as_one_step_edits_every_selected_block", test_apply_node_edits_as_one_step_edits_every_selected_block);
    test("test_apply_node_edits_as_one_step_stops_collecting_edits_when_done", test_apply_node_edits_as_one_step_stops_collecting_edits_when_done);
    test("test_apply_source_and_keep_selection_keeps_the_panel_blocks", test_apply_source_and_keep_selection_keeps_the_panel_blocks);
}

if (import.meta.main) {
    main();
}
