import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { triggerHistoryButtonClick, openThreeBlocks, readBodyText, readHistoryLength, insertTextAtEndOfDrawer } from "../../../tests/actions/edit/historyButtonsHelpers.ts";

async function assertResetEditorHistoryOnLoadLeavesOneStepAtIndexZero() {
    // Scenario: a load starts a new history with one step.
    await openThreeBlocks();
    assert.equal(await readHistoryLength(), 1);
    assert.equal(await executeExpression("state.editorHistoryIndex"), 0);
}

async function assertCommitTypingBurstAddsReadableTextAsANewStep() {
    // Scenario: readable typed text becomes one more history step.
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    assert.equal(await readHistoryLength(), 2);
    assert.equal(await executeExpression("state.editorHistoryIndex"), 1);
}

async function assertCommitTypingBurstSkipsUnreadableText() {
    // Scenario: text that Mermaid cannot read does not become a history step.
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D[');
    assert.equal(await readHistoryLength(), 1);
}

async function assertApplyEditorUndoPutsBackTheTextFromBeforeTheTypedStep() {
    // Scenario: Undo after a typed step shows the first text again, and moves the index back.
    await openThreeBlocks();
    const textBefore = await readBodyText();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readBodyText(), textBefore);
    assert.equal(await executeExpression("state.editorHistoryIndex"), 0);
}

async function assertApplyEditorRedoMovesTheIndexForwardAfterAnUndo() {
    // Scenario: Redo after Undo goes back to the typed step.
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    await triggerHistoryButtonClick("editorRedoBtn");
    assert.equal(await executeExpression("state.editorHistoryIndex"), 1);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_reset_editor_history_on_load_leaves_one_step_at_index_zero", assertResetEditorHistoryOnLoadLeavesOneStepAtIndexZero);
    test("test_commit_typing_burst_adds_readable_text_as_a_new_step", assertCommitTypingBurstAddsReadableTextAsANewStep);
    test("test_commit_typing_burst_skips_unreadable_text", assertCommitTypingBurstSkipsUnreadableText);
    test("test_apply_editor_undo_puts_back_the_text_from_before_the_typed_step", assertApplyEditorUndoPutsBackTheTextFromBeforeTheTypedStep);
    test("test_apply_editor_redo_moves_the_index_forward_after_an_undo", assertApplyEditorRedoMovesTheIndexForwardAfterAnUndo);
}

if (import.meta.main) {
    main();
}
