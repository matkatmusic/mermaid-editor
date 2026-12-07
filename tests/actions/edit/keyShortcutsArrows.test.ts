import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { buildLongChain, initShortcutTest, getThreeBlocksSource, getTwoParentsSource } from "./key-shortcuts-helpers.ts";

async function assertArrowDownSelectsTheNodeTheSelectedNodeLeadsTo() {
    await initShortcutTest(getThreeBlocksSource());
    await dispatchMouseClickOnNode("B_A");
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_B");
}

async function assertArrowUpSelectsTheNodeThatLeadsToTheSelectedNode() {
    await initShortcutTest(getThreeBlocksSource());
    await dispatchMouseClickOnNode("B_C");
    await dispatchKeyPress(KeyName.ArrowUp);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_B");
}

async function assertArrowDownTakesTheFirstNodeInEdgeOrderWhenThereAreSeveral() {
    await initShortcutTest(getSearchFixtureSource());
    await dispatchMouseClickOnNode("Q_FIRST");
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await executeExpression("selectedEditorNodeId"), "Q_CHOICE_FIRST_YES");
}

async function assertArrowUpTakesTheFirstNodeInEdgeOrderWhenThereAreSeveral() {
    await initShortcutTest(getTwoParentsSource());
    await dispatchMouseClickOnNode("B_M");
    await dispatchKeyPress(KeyName.ArrowUp);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_X");
}

async function assertArrowDownCentersTheNewlySelectedNode() {
    await initShortcutTest(buildLongChain(40));
    await dispatchMouseClickOnNode("B_N5");
    for (let step = 0; step < 14; step++)
        await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_N19");
    // const offsetFromCenter = await executeExpression(`(() => {
    const offsetFromCenter = await executeExpression<number>(`(() => {
    const output = document.getElementById('output').getBoundingClientRect();
    const node = document.querySelector('#diagram [id*="flowchart-B_N19-"]').getBoundingClientRect();
    return Math.abs(node.top + node.height / 2 - (output.top + output.height / 2));
  })()`);
    assert.ok(offsetFromCenter < 20, `node is ${offsetFromCenter}px from the center`);
}

async function assertArrowDownDoesNothingWhileFocusIsInATextBox() {
    await initShortcutTest(getThreeBlocksSource());
    await dispatchMouseClickOnNode("B_A");
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    // Task 54
    test("test_arrow_down_selects_the_node_the_selected_node_leads_to", assertArrowDownSelectsTheNodeTheSelectedNodeLeadsTo);
    test("test_arrow_up_selects_the_node_that_leads_to_the_selected_node", assertArrowUpSelectsTheNodeThatLeadsToTheSelectedNode);
    test("test_arrow_down_takes_the_first_node_in_edge_order_when_there_are_several", assertArrowDownTakesTheFirstNodeInEdgeOrderWhenThereAreSeveral);
    test("test_arrow_up_takes_the_first_node_in_edge_order_when_there_are_several", assertArrowUpTakesTheFirstNodeInEdgeOrderWhenThereAreSeveral);
    test("test_arrow_down_centers_the_newly_selected_node", assertArrowDownCentersTheNewlySelectedNode);
    test("test_arrow_down_does_nothing_while_focus_is_in_a_text_box", assertArrowDownDoesNothingWhileFocusIsInATextBox);
}

if (import.meta.main) {
    main();
}
