import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { triggerInspectorAction } from "../../../tests/inspector-helpers.ts";
import { readArrows, readSource, selectNodesAfterLoadingFixtureDiagram } from "../../../tests/views/inspector/multi-node-actions-helpers.ts";
import { CHAIN, DETACHED, readBodyLines, loadLinesAndSelectNodes as startWithChainSelection } from "../../../tests/views/inspector/multi-node-detach-merge-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_swap_selected_nodes_changes_the_source", async () => {
    // Scenario: the swap item changes the text of the diagram.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    const sourceBefore = await readSource();
    await triggerInspectorAction("swap-nodes");
    assert.notEqual(await readSource(), sourceBefore);
});

test("test_link_selected_nodes_adds_one_arrow_from_first_to_second", async () => {
    // Scenario: link adds an arrow from the block selected first to the block selected second.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_THREE");
    await triggerInspectorAction("link-nodes");
    assert.ok((await readArrows()).includes("B_ONE --> B_THREE"));
});

test("test_move_arrow_of_selected_nodes_detach_turns_a_chain_into_a_detached_node", async () => {
    // Scenario: the split off item moves the arrow of the middle block.
    await startWithChainSelection(CHAIN, "B_A", "B_B", "B_C");
    await triggerInspectorAction("detach-node");
    assert.deepEqual(await readBodyLines(), DETACHED);
});

test("test_move_arrow_of_selected_nodes_merge_turns_a_detached_node_into_a_chain", async () => {
    // Scenario: the splice between item moves the arrow into the middle.
    await startWithChainSelection(DETACHED, "B_A", "B_B", "B_C");
    await triggerInspectorAction("merge-node");
    assert.deepEqual(await readBodyLines(), CHAIN);
});
