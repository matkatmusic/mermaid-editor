import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { selectMultiNodeLevel, dispatchClickAndWaitForEditorAction, isShown, readArrows, readGraphValues, readHistoryLength, readPressedAlignButtons, readSource, selectNodesAfterLoadingFixtureDiagram } from "./multi-node-actions-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_start_with_selection_shows_the_multi_node_panel", async () => {
    // Action: load the diagram and select two blocks.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    // Check: the panel lists both ids. The list is a text box, so its ids are its value, not its text content.
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_ONE\nB_TWO");
});

test("test_read_source_returns_the_loaded_diagram", async () => {
    // Action: load the diagram.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE");
    // Check: the source starts with the flowchart line.
    const source = await readSource();
    assert.ok(source.startsWith("flowchart TD"));
});

test("test_read_arrows_returns_each_trimmed_arrow_line", async () => {
    // Action: load the diagram.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE");
    // Check: the first arrow is trimmed.
    const arrows = await readArrows();
    assert.equal(arrows[0], "B_ONE --> B_TWO");
});

test("test_choose_level_sets_the_level_of_the_selected_blocks", async () => {
    // Action: choose level 3 for two blocks.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    await selectMultiNodeLevel("3");
    // Check: both blocks have level 3.
    assert.deepEqual(await readGraphValues("node.level", ["B_ONE", "B_TWO"]), [3, 3]);
});

test("test_click_and_wait_makes_one_history_step", async () => {
    // Action: click the right justification button.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    const lengthBefore = await readHistoryLength();
    await dispatchClickAndWaitForEditorAction("#multiNodeAlignRow button[data-justification='right']");
    // Check: the history grows by one and the button shows pressed.
    assert.equal(await readHistoryLength(), lengthBefore + 1);
    assert.ok((await readPressedAlignButtons()).includes("right"));
});

test("test_is_shown_is_false_for_the_class_row_of_mixed_block_types", async () => {
    // Action: select a block and a decision.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "Q_A");
    // Check: the class row is hidden.
    assert.equal(await isShown("multiNodeClassRow"), false);
});
