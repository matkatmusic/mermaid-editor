import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { getChain, triggerClickAndWait, getDetached, readBodyLines, readButton, readHistoryLength, loadLinesAndSelectNodes } from "./multiNodeDetachMergeHelpers.ts";

async function assertLoadLinesAndSelectNodesLoadsTheLinesAndSelectsEveryNode() {
    // Load the chain and select three nodes, then check the diagram body and the selected ids.
    await loadLinesAndSelectNodes(getChain(), "B_A", "B_B", "B_C");
    assert.deepEqual(await readBodyLines(), getChain());
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_A\nB_B\nB_C");
}

// async function assertTriggerClickAndWaitOnTheDetachSelectorRunsTheMenuActionAndAddsOneHistoryEntry() {
//     // Select the chain nodes, click detach through the helper, then check the body and the history length.
//     await loadLinesAndSelectNodes(getChain(), "B_A", "B_B", "B_C");
//     const lengthBefore = await readHistoryLength();
//     await triggerClickAndWait("#multiDetachBtn");
//     assert.deepEqual(await readBodyLines(), getDetached());
//     assert.equal(await readHistoryLength(), lengthBefore + 1);
// }
async function assertTriggerClickAndWaitOnTheMergeSelectorRunsTheMenuActionAndAddsOneHistoryEntry() {
    // Select the detached nodes, click merge through the helper, then check the body and the history length.
    await loadLinesAndSelectNodes(getDetached(), "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    await triggerClickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), getChain());
    assert.equal(await readHistoryLength(), lengthBefore + 1);
}

async function assertReadButtonReturnsVisibleDisabledAndTitleOfTheElement() {
    // Read the undo button and check that the tuple holds two booleans and a string.
    await loadLinesAndSelectNodes(getChain(), "B_A");
    const [visible, disabled, title] = await readButton("editorUndoBtn");
    assert.equal(typeof visible, "boolean");
    assert.equal(typeof disabled, "boolean");
    assert.equal(typeof title, "string");
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_loadLinesAndSelectNodes_loads_the_lines_and_selects_every_node", assertLoadLinesAndSelectNodesLoadsTheLinesAndSelectsEveryNode);
    // test("test_triggerClickAndWait_on_the_detach_selector_runs_the_menu_action_and_adds_one_history_entry", assertTriggerClickAndWaitOnTheDetachSelectorRunsTheMenuActionAndAddsOneHistoryEntry);
    test("test_triggerClickAndWait_on_the_merge_selector_runs_the_menu_action_and_adds_one_history_entry", assertTriggerClickAndWaitOnTheMergeSelectorRunsTheMenuActionAndAddsOneHistoryEntry);
    test("test_readButton_returns_visible_disabled_and_title_of_the_element", assertReadButtonReturnsVisibleDisabledAndTitleOfTheElement);
}

if (import.meta.main) {
    main();
}
