import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { CHAIN, triggerClickAndWait, DETACHED, readBodyLines, readButton, readHistoryLength, loadLinesAndSelectNodes } from "./multi-node-detach-merge-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_loadLinesAndSelectNodes_loads_the_lines_and_selects_every_node", async () => {
    // Load the chain and select three nodes, then check the diagram body and the selected ids.
    await loadLinesAndSelectNodes(CHAIN, "B_A", "B_B", "B_C");
    assert.deepEqual(await readBodyLines(), CHAIN);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_A\nB_B\nB_C");
});

test("test_triggerClickAndWait_on_the_detach_selector_runs_the_menu_action_and_adds_one_history_entry", async () => {
    // Select the chain nodes, click detach through the helper, then check the body and the history length.
    await loadLinesAndSelectNodes(CHAIN, "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    await triggerClickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), DETACHED);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_readButton_returns_visible_disabled_and_title_of_the_element", async () => {
    // Read the undo button and check that the tuple holds two booleans and a string.
    await loadLinesAndSelectNodes(CHAIN, "B_A");
    const [visible, disabled, title] = await readButton("editorUndoBtn");
    assert.equal(typeof visible, "boolean");
    assert.equal(typeof disabled, "boolean");
    assert.equal(typeof title, "string");
});
