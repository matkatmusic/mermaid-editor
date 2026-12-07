import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickOnNode, getHighlightedNodeIds, Modifier } from "../../../tests/real-input.ts";

async function resetEditorToThreeBlocks(): Promise<void> {
    const threeBlocks = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
    await resetEditorFixture();
    await setEditorSource(threeBlocks);
}

async function test_toggle_node_in_selection_adds_an_unselected_node_after_the_selected_ones(): Promise<void> {
    // Scenario: toggling an unselected node keeps the old nodes and adds the new node.
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A", "B_C"]);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
}

async function test_toggle_node_in_selection_removes_a_selected_node_and_keeps_the_rest(): Promise<void> {
    // Scenario: toggling a selected node takes only that node out.
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_A", "B_C"]);
}

async function test_toggle_node_in_selection_down_to_one_node_makes_it_the_single_selection(): Promise<void> {
    // Scenario: toggling off the second of two nodes leaves one single selected node.
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_toggle_node_in_selection_adds_an_unselected_node_after_the_selected_ones", test_toggle_node_in_selection_adds_an_unselected_node_after_the_selected_ones);
    test("test_toggle_node_in_selection_removes_a_selected_node_and_keeps_the_rest", test_toggle_node_in_selection_removes_a_selected_node_and_keeps_the_rest);
    test("test_toggle_node_in_selection_down_to_one_node_makes_it_the_single_selection", test_toggle_node_in_selection_down_to_one_node_makes_it_the_single_selection);
}

if (import.meta.main) {
    main();
}
