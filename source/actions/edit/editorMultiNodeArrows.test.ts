import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browserHarness.ts";
import { triggerInspectorAction } from "../../../tests/inspectorHelpers.ts";
import { readArrows, readSource, selectNodesAfterLoadingFixtureDiagram } from "../../../tests/views/inspector/multiNodeActionsHelpers.ts";
import { getChain, getDetached, readBodyLines, loadLinesAndSelectNodes as startWithChainSelection } from "../../../tests/views/inspector/multiNodeDetachMergeHelpers.ts";

async function test_assertSwapSelectedNodesChangesTheSource(): Promise<void> {
    // Scenario: the swap item changes the text of the diagram.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_TWO");
    const sourceBefore = await readSource();
    await triggerInspectorAction("swap-nodes");
    assert.notEqual(await readSource(), sourceBefore);
}

async function test_assertLinkSelectedNodesAddsOneArrowFromFirstToSecond(): Promise<void> {
    // Scenario: link adds an arrow from the block selected first to the block selected second.
    await selectNodesAfterLoadingFixtureDiagram("B_ONE", "B_THREE");
    await triggerInspectorAction("link-nodes");
    assert.ok((await readArrows()).includes("B_ONE --> B_THREE"));
}

// async function test_assertMoveArrowOfSelectedNodesDetachTurnsAChainIntoADetachedNode(): Promise<void> {
//     // Scenario: the split off item moves the arrow of the middle block.
//     await startWithChainSelection(getChain(),"B_A", "B_B", "B_C");
//     await triggerInspectorAction("detach-node");
//     assert.deepEqual(await readBodyLines(), getDetached());
// }

async function test_assertMoveArrowOfSelectedNodesMergeTurnsADetachedNodeIntoAChain(): Promise<void> {
    // Scenario: the splice between item moves the arrow into the middle.
    await startWithChainSelection(getDetached(),"B_A", "B_B", "B_C");
    await triggerInspectorAction("merge-node");
    assert.deepEqual(await readBodyLines(), getChain());
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_swap_selected_nodes_changes_the_source", test_assertSwapSelectedNodesChangesTheSource);
    test("test_link_selected_nodes_adds_one_arrow_from_first_to_second", test_assertLinkSelectedNodesAddsOneArrowFromFirstToSecond);
    // test("test_move_arrow_of_selected_nodes_detach_turns_a_chain_into_a_detached_node",test_assertMoveArrowOfSelectedNodesDetachTurnsAChainIntoADetachedNode);
    test("test_move_arrow_of_selected_nodes_merge_turns_a_detached_node_into_a_chain", test_assertMoveArrowOfSelectedNodesMergeTurnsADetachedNodeIntoAChain);
}

if (import.meta.main) {
    main();
}
