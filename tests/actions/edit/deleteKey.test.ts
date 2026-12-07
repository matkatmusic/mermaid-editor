import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getFourBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_D["D"]\n  B_A --> B_B\n  B_B --> B_C\n  B_C --> B_D';
}

function getOneQuestionSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
}

async function resetEditorToSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}

async function readEditorSource(): Promise<string> {
    return executeExpression("codeBox.value");
}

async function assertDeleteKeyRemovesTheSingleSelectedBlock() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Delete);
    const source = await readEditorSource();
    assert.ok(!source.includes("B_B"));
    assert.ok(source.includes("B_A --> B_C"));
}

async function assertBackspaceKeyRemovesTheSingleSelectedBlock() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Backspace);
    assert.ok(!(await readEditorSource()).includes("B_B"));
}

async function assertDeleteKeyRemovesEverySelectedBlockAsOneUndoStep() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    const historyLengthBefore: number = await executeExpression("editorHistory.length");
    await dispatchKeyPress(KeyName.Delete);
    const source = await readEditorSource();
    assert.ok(!source.includes("B_B"));
    assert.ok(!source.includes("B_C"));
    assert.ok(source.includes("B_A --> B_D"));
    assert.equal(await executeExpression("editorHistory.length"), historyLengthBefore + 1);
}

async function assertDeleteKeyRemovesAQuestionAndKeepsThePathOfItsFirstChoice() {
    await resetEditorToSource(getOneQuestionSource());
    await dispatchMouseClickOnNode("Q_ASK");
    await dispatchKeyPress(KeyName.Delete);
    const source = await readEditorSource();
    assert.ok(!source.includes("Q_ASK"));
    assert.ok(source.includes("B_START --> B_YES"));
    assert.ok(!source.includes("B_START --> B_NO"));
}

async function assertDeleteKeyDoesNothingWhileFocusIsInTheNodeTextInput() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.Delete);
    assert.ok((await readEditorSource()).includes("B_B"));
}

async function assertDeleteKeyDoesNothingWhileFocusIsOutsideTheDiagramView() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    // await executeExpression("document.getElementById('editorUndoBtn').focus()");
    // The undo button is disabled before an edit, and a disabled button cannot take the focus.
    await executeExpression("document.getElementById('lightDarkModeBtn').focus()");
    await dispatchKeyPress(KeyName.Delete);
    assert.ok((await readEditorSource()).includes("B_B"));
}

async function assertDeleteKeyDoesNothingWhileFocusIsInTheSourceEditor() {
    await resetEditorToSource(getFourBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await executeExpression("codeBox.focus()");
    await dispatchKeyPress(KeyName.Delete);
    assert.ok((await readEditorSource()).includes("B_B"));
}

function registerDeleteKeyTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_delete_key_removes_the_single_selected_block", assertDeleteKeyRemovesTheSingleSelectedBlock);
    test("test_backspace_key_removes_the_single_selected_block", assertBackspaceKeyRemovesTheSingleSelectedBlock);
    test("test_delete_key_removes_every_selected_block_as_one_undo_step", assertDeleteKeyRemovesEverySelectedBlockAsOneUndoStep);
    test("test_delete_key_removes_a_question_and_keeps_the_path_of_its_first_choice", assertDeleteKeyRemovesAQuestionAndKeepsThePathOfItsFirstChoice);
    test("test_delete_key_does_nothing_while_focus_is_in_the_node_text_input", assertDeleteKeyDoesNothingWhileFocusIsInTheNodeTextInput);
    test("test_delete_key_does_nothing_while_focus_is_outside_the_diagram_view", assertDeleteKeyDoesNothingWhileFocusIsOutsideTheDiagramView);
    test("test_delete_key_does_nothing_while_focus_is_in_the_source_editor", assertDeleteKeyDoesNothingWhileFocusIsInTheSourceEditor);
}

describe("delete key", registerDeleteKeyTests);
