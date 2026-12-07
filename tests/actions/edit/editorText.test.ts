import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, executeEditorAction, selectEditorNode } from "../../editor-helpers.ts";
import { readInspectorState } from "../../inspectorHelpers.ts";

async function assertInlineQuestionTextEditPersists() {
    await resetEditorFixture();
    // Step: click the Q1 question node, type a new label into the inspector's Text input, and press Enter.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Can I stay calm?'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()");
    await executeExpression("window.editorActionPromise");
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    // Step: the question's declaration is rewritten with brace syntax.
    assert.ok(source.includes('Q_Q1{"Can I stay calm?"}'));
    // Step: the edited node stays selected; the inspector keeps showing it after the commit.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    await assertEditorSourceIsSavedAndValid();
}

async function assertInlineStaticBlockTextEditPersists() {
    await resetEditorFixture();
    // Step: click the LetGo block node, type a new label into the inspector's Text input, and press Enter.
    await dispatchNodeClick("B_LetGo");
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Pause the conversation'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()");
    await executeExpression("window.editorActionPromise");
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    // Step: the block's declaration is rewritten with rectangle syntax.
    assert.ok(source.includes('B_LetGo["Pause the conversation"]'));
    await assertEditorSourceIsSavedAndValid();
}

async function executeQuestionRemovalCancelAfterCyclingPath() {
    // Step: start removing Q1, cycle to the other candidate path, then cancel; nothing changes.
    await selectEditorNode("Q_Q1");
    await executeEditorAction("removeQuestion");
    await executeExpression("document.getElementById('nextRemovalPathBtn').click()");
    await executeExpression("document.getElementById('cancelRemoveQuestionBtn').click()");
    // let source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I be calm?"}'));
}

async function executeQuestionRemovalConfirmAfterCyclingPath(): Promise<string> {
    // Step: remove Q1 again, cycle to the other candidate path, and confirm.
    await selectEditorNode("Q_Q1");
    await executeEditorAction("removeQuestion");
    await executeExpression("document.getElementById('nextRemovalPathBtn').click()");
    await executeExpression("document.getElementById('confirmRemoveQuestionBtn').click()");
    await executeExpression("window.editorActionPromise");
    // source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    // Step: Q1 is gone, and the source is saved to disk and parses cleanly.
    assert.ok(!source.includes('Q_Q1{"Can I be calm?"}'));
    const savedAfterConfirm = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`).then(readResponseText);
    assert.equal(savedAfterConfirm, source);
    await executeExpression(`mermaid.parse(${JSON.stringify(source)})`);
    return source;
}

function readResponseText(response: Response): Promise<string> {
    return response.text();
}

async function assertUndoAndRedoRestoreAndRemoveQuestion() {
    // Step: undo brings Q1 back.
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // source = await executeExpression("codeBox.value");
    const sourceAfterUndo = await executeExpression<string>("codeBox.value");
    assert.ok(sourceAfterUndo.includes('Q_Q1{"Can I be calm?"}'));

    // Step: redo removes it again.
    await executeExpression("window.applyEditorRedo(); window.editorActionPromise");
    // source = await executeExpression("codeBox.value");
    const sourceAfterRedo = await executeExpression<string>("codeBox.value");
    assert.ok(!sourceAfterRedo.includes('Q_Q1{"Can I be calm?"}'));
}

async function assertQuestionRemovalPreviewCancelConfirmUndoAndRedoPersist() {
    await resetEditorFixture();
    await executeQuestionRemovalCancelAfterCyclingPath();
    await executeQuestionRemovalConfirmAfterCyclingPath();
    await assertUndoAndRedoRestoreAndRemoveQuestion();
}

function registerEditorTextTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_inline_question_text_edit_persists", assertInlineQuestionTextEditPersists);
    test("test_inline_static_block_text_edit_persists", assertInlineStaticBlockTextEditPersists);
    test("test_question_removal_preview_cancel_confirm_undo_and_redo_persist", assertQuestionRemovalPreviewCancelConfirmUndoAndRedoPersist);
}

describe("editor text", registerEditorTextTests);
