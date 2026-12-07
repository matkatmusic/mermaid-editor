import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, getHighlightedNodeIds, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

async function resetEditorToThreeBlocks() {
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
}

async function assertCmdClickAddsASecondNodeToTheSelection() {
    await resetEditorToThreeBlocks();
    // Step: plain click B_A, then Cmd-click B_C.
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    // Step: both nodes carry the selection highlight.
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A", "B_C"]);
}

async function assertCmdClickOnASelectedNodeTakesItOutOfTheSelection() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    // Step: Cmd-click B_B again; B_A and B_C stay selected.
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A", "B_C"]);
}

async function assertCmdClickDownToOneNodeMakesItTheSingleSelection() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    // Step: Cmd-click B_B again; only B_A is left and the inspector follows it.
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A"]);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
}

async function assertPlainClickAfterAMultiSelectionSelectsOnlyThatNode() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_C");
    assert.deepEqual(await getHighlightedNodeIds(), ["B_C"]);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_C");
}

async function assertNodeInspectorIsEmptyWhileTwoNodesAreSelected() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
}

async function assertEscapeClearsTheWholeMultiSelection() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchKeyPress(KeyName.Escape);
    assert.deepEqual(await getHighlightedNodeIds(), []);
}

function registerMultiSelectTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_cmd_click_adds_a_second_node_to_the_selection", assertCmdClickAddsASecondNodeToTheSelection);
    test("test_cmd_click_on_a_selected_node_takes_it_out_of_the_selection", assertCmdClickOnASelectedNodeTakesItOutOfTheSelection);
    test("test_cmd_click_down_to_one_node_makes_it_the_single_selection", assertCmdClickDownToOneNodeMakesItTheSingleSelection);
    test("test_plain_click_after_a_multi_selection_selects_only_that_node", assertPlainClickAfterAMultiSelectionSelectsOnlyThatNode);
    test("test_node_inspector_is_empty_while_two_nodes_are_selected", assertNodeInspectorIsEmptyWhileTwoNodesAreSelected);
    test("test_escape_clears_the_whole_multi_selection", assertEscapeClearsTheWholeMultiSelection);
}

describe("multi select", registerMultiSelectTests);
