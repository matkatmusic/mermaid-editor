import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';

test("test_page_has_an_editor_action_promise_at_load", async () => {
    // Scenario: window.editorActionPromise is a promise before any action runs.
    await resetEditorFixture();
    const isPromise = await executeExpression<boolean>("window.editorActionPromise instanceof Promise");
    assert.equal(isPromise, true);
});

test("test_select_editor_node_shows_the_node_id_in_the_selected_node_box", async () => {
    // Scenario: selecting a node writes its id into the selected node box and opens the node actions.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await executeExpression("window.selectEditorNode('B_A')");
    const selectedText = await executeExpression<string>("document.getElementById('selectedNode').textContent");
    assert.equal(selectedText, "B_A");
    const actionsAreOpen = await executeExpression<boolean>("document.getElementById('nodeActions').classList.contains('open')");
    assert.equal(actionsAreOpen, true);
});

test("test_select_editor_node_with_null_closes_the_node_actions", async () => {
    // Scenario: selecting nothing clears the selected node box and closes the node actions.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await executeExpression("window.selectEditorNode('B_A')");
    await executeExpression("window.selectEditorNode(null)");
    const selectedText = await executeExpression<string>("document.getElementById('selectedNode').textContent");
    assert.equal(selectedText, "");
    const actionsAreOpen = await executeExpression<boolean>("document.getElementById('nodeActions').classList.contains('open')");
    assert.equal(actionsAreOpen, false);
});

async function addBlockAfterBlockA() {
    await executeExpression("window.selectEditorNode('B_A'); window.addBlockAfter(); window.editorActionPromise");
}

test("test_apply_editor_source_writes_the_new_source_into_the_code_box", async () => {
    // Scenario: an edit that applies a new source puts a new block into the code box.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await addBlockAfterBlockA();
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("B_NEW"));
});

test("test_apply_editor_source_adds_one_undo_step", async () => {
    // Scenario: an edit adds exactly one history entry.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    const countBefore = await executeExpression<number>("window.state.editorHistory.length");
    await addBlockAfterBlockA();
    const countAfter = await executeExpression<number>("window.state.editorHistory.length");
    assert.equal(countAfter, countBefore + 1);
});

test("test_apply_editor_source_with_record_history_false_adds_no_undo_step", async () => {
    // Scenario: an undo applies the old source without adding a history entry.
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await addBlockAfterBlockA();
    const countBeforeUndo = await executeExpression<number>("window.state.editorHistory.length");
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    const countAfterUndo = await executeExpression<number>("window.state.editorHistory.length");
    assert.equal(countAfterUndo, countBeforeUndo);
});
