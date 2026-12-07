import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { getScrollFixtureName, loadScrollFixtureSource } from "../../fixtures.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getTwoBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

function getTypedLine(): string {
    return '\n  B_TYPED["Typed block"]';
}

async function loadScrollFixture() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getScrollFixtureName()}`, { method: "PUT", body: loadScrollFixtureSource() });
    await executeExpression(`loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
}

// Writes the source with no input event, so no other part of the page writes the source afterwards.
async function loadTwoBlocksAndFocusSourceEnd() {
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(getTwoBlocksSource())}; render()`);
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(codeBox.value.length, codeBox.value.length)");
}

async function assertTypingInTheSourceEditorRedrawsTheDiagram() {
    await loadTwoBlocksAndFocusSourceEnd();
    await send("Input.insertText", { text: getTypedLine() });
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_TYPED-\"]')");
}

async function assertReadOnlySourceEditorRefusesTyping() {
    await loadTwoBlocksAndFocusSourceEnd();
    await executeExpression("codeBox.readOnly = true; codeBox.focus()");
    await send("Input.insertText", { text: getTypedLine() });
    // Step: the editor reads typed text a moment later, so wait before the check.
    await waitForTwoFrames();
    const value = await executeExpression("codeBox.value");
    await executeExpression("codeBox.readOnly = false");
    assert.equal(value, getTwoBlocksSource());
}

async function assertCommandZInTheSourceEditorUndoesTyping() {
    await loadTwoBlocksAndFocusSourceEnd();
    await send("Input.insertText", { text: getTypedLine() });
    await waitForExpression("codeBox.value.includes('B_TYPED')");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.equal(await executeExpression("codeBox.value"), getTwoBlocksSource());
}

async function assertUndoAfterABlockClickRemovesOnlyTheTypedText() {
    // Scenario: a block click writes the view state into the source; undo must not damage that write.
    await resetEditorFixture();
    await setEditorSource(getTwoBlocksSource());
    // Step: type a new block line after the first line.
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(codeBox.value.indexOf('\\n'), codeBox.value.indexOf('\\n'))");
    await send("Input.insertText", { text: getTypedLine() });
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_TYPED-\"]')");
    // Step: a click on another block writes the saved view state line.
    await dispatchNodeClick("B_B");
    await waitForExpression("codeBox.value.includes('\"lastSelectedNodeId\":\"B_B\"')");
    const valueAfterClick = await executeExpression<string>("codeBox.value");
    // Step: undo removes the typed line and nothing else.
    await executeExpression("codeBox.focus()");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.equal(await executeExpression("codeBox.value"), valueAfterClick.replace(getTypedLine(), ""));
}

async function assertViewStateSaveKeepsTheEditorScrollPosition() {
    // Scenario: an arrow key moves the selection and saves the view state; the source stays where it is.
    await loadScrollFixture();
    await selectEditorNode("B_RAISE_ISSUE");
    await executeExpression("codeBox.scrollTop = 300");
    await waitForTwoFrames();
    await executeExpression("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))");
    await waitForExpression("state.selectedEditorNodeId !== 'B_RAISE_ISSUE' && codeBox.value.includes(`\"lastSelectedNodeId\":\"${state.selectedEditorNodeId}\"`)");
    await waitForTwoFrames();
    assert.equal(await executeExpression("codeBox.scrollTop"), 300);
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getScrollFixtureName()}`, { method: "PUT", body: loadScrollFixtureSource() });
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_typing_in_the_source_editor_redraws_the_diagram", assertTypingInTheSourceEditorRedrawsTheDiagram);
    test("test_read_only_source_editor_refuses_typing", assertReadOnlySourceEditorRefusesTyping);
    test("test_command_z_in_the_source_editor_undoes_typing", assertCommandZInTheSourceEditorUndoesTyping);
    test("test_undo_after_a_block_click_removes_only_the_typed_text", assertUndoAfterABlockClickRemovesOnlyTheTypedText);
    test("test_view_state_save_keeps_the_editor_scroll_position", assertViewStateSaveKeepsTheEditorScrollPosition);
}

if (import.meta.main) {
    main();
}
