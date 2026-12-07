import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { readInspectorState } from "../../inspectorHelpers.ts";

async function assertCancelDiscardsUncommittedTextAndClosesTheInspector() {
    await resetEditorFixture();
    // Step: open Q1's inspector and type text without pressing Enter.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("document.getElementById('nodeTextInput').value = 'typed but not committed'");
    // Step: press Cancel; the inspector closes and the source is unchanged.
    await executeExpression("document.getElementById('nodeInspectorDismissBtn').click()");
    assert.equal((await readInspectorState()).hidden, true);
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I be calm?"}'));
    // Step: reopening Q1 shows the saved label, not the typed text.
    await dispatchNodeClick("Q_Q1");
    assert.equal((await readInspectorState()).text, "Can I be calm?");
}

async function assertEscapeDiscardsUncommittedTextAndClosesTheInspector() {
    await resetEditorFixture();
    // Step: open Q1's inspector and type text without pressing Enter.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("document.getElementById('nodeTextInput').value = 'typed but not committed'");
    // Step: press Escape in the input; the inspector closes and the source is unchanged.
    await executeExpression("document.getElementById('nodeTextInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
    assert.equal((await readInspectorState()).hidden, true);
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I be calm?"}'));
}

async function assertClickingEmptyDrawingSpaceClosesTheInspector() {
    await resetEditorFixture();
    // Step: open Q1's inspector.
    await dispatchNodeClick("Q_Q1");
    assert.equal((await readInspectorState()).hidden, false);
    // Step: click the #output box itself (no node under the pointer); the inspector closes.
    await executeExpression("document.getElementById('output').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    assert.equal((await readInspectorState()).hidden, true);
}

async function assertClickingAnotherNodeRetargetsTheInspectorAndDiscardsText() {
    await resetEditorFixture();
    // Step: open Q1's inspector and type text without pressing Enter.
    await dispatchNodeClick("Q_Q1");
    await executeExpression("document.getElementById('nodeTextInput').value = 'typed but not committed'");
    // Step: click LetGo; the inspector now shows LetGo and the typed text is gone.
    await dispatchNodeClick("B_LetGo");
    const state = await readInspectorState();
    assert.equal(state.hidden, false);
    assert.equal(state.title, "static block");
    assert.equal(state.text, "Let it go");
    // const source = await executeExpression("codeBox.value");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_Q1{"Can I be calm?"}'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_cancel_discards_uncommitted_text_and_closes_the_inspector", assertCancelDiscardsUncommittedTextAndClosesTheInspector);
    test("test_escape_discards_uncommitted_text_and_closes_the_inspector", assertEscapeDiscardsUncommittedTextAndClosesTheInspector);
    test("test_clicking_empty_drawing_space_closes_the_inspector", assertClickingEmptyDrawingSpaceClosesTheInspector);
    test("test_clicking_another_node_retargets_the_inspector_and_discards_text", assertClickingAnotherNodeRetargetsTheInspectorAndDiscardsText);
}

if (import.meta.main) {
    main();
}
