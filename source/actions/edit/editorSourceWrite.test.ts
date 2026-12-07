import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

async function addBlockAfterBlockA() {
    await executeExpression("window.selectEditorNode('B_A'); window.addBlockAfter(); window.editorActionPromise");
}

async function test_apply_editor_source_writes_the_new_source_into_the_code_box() {
    // Scenario: an edit that applies a new source puts a new block into the code box.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    await addBlockAfterBlockA();
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("B_NEW"));
}

async function test_apply_editor_source_adds_one_undo_step() {
    // Scenario: an edit adds exactly one history entry.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    const countBefore = await executeExpression<number>("window.state.editorHistory.length");
    await addBlockAfterBlockA();
    const countAfter = await executeExpression<number>("window.state.editorHistory.length");
    assert.equal(countAfter, countBefore + 1);
}

async function test_apply_editor_source_with_record_history_false_adds_no_undo_step() {
    // Scenario: an undo applies the old source without adding a history entry.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    await addBlockAfterBlockA();
    const countBeforeUndo = await executeExpression<number>("window.state.editorHistory.length");
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    const countAfterUndo = await executeExpression<number>("window.state.editorHistory.length");
    assert.equal(countAfterUndo, countBeforeUndo);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_apply_editor_source_writes_the_new_source_into_the_code_box", test_apply_editor_source_writes_the_new_source_into_the_code_box);
    test("test_apply_editor_source_adds_one_undo_step", test_apply_editor_source_adds_one_undo_step);
    test("test_apply_editor_source_with_record_history_false_adds_no_undo_step", test_apply_editor_source_with_record_history_false_adds_no_undo_step);
}

if (import.meta.main) {
    main();
}
