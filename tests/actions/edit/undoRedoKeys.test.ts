import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

async function readEditorSource(): Promise<string> {
    return executeExpression("codeBox.value");
}

// Leaves the editor with B_B removed and the earlier source in the undo history.
async function setUpEditorAfterRemovingB() {
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Delete);
    assert.ok(!(await readEditorSource()).includes("B_B"));
}

async function assertCmdZUndoesTheLastEdit() {
    await setUpEditorAfterRemovingB();
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.ok((await readEditorSource()).includes("B_B"));
}

async function assertCmdShiftZRedoesTheUndoneEdit() {
    await setUpEditorAfterRemovingB();
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    await dispatchKeyPress(KeyName.UpperZ, Modifier.Meta | Modifier.Shift);
    assert.ok(!(await readEditorSource()).includes("B_B"));
}

async function assertCmdZDoesNothingInTheAppWhileFocusIsInATextBox() {
    await setUpEditorAfterRemovingB();
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.ok(!(await readEditorSource()).includes("B_B"));
}

async function assertCmdZCallsPreventDefaultOnlyWhenTheAppHandlesTheKey() {
    await setUpEditorAfterRemovingB();
    await executeExpression("window.defaultPreventedKeys = []; document.addEventListener('keydown', (event) => window.defaultPreventedKeys.push(event.defaultPrevented), false)");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.deepEqual(await executeExpression("window.defaultPreventedKeys"), [true, false]);
}

function registerUndoRedoKeyTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_cmd_z_undoes_the_last_edit", assertCmdZUndoesTheLastEdit);
    test("test_cmd_shift_z_redoes_the_undone_edit", assertCmdShiftZRedoesTheUndoneEdit);
    test("test_cmd_z_does_nothing_in_the_app_while_focus_is_in_a_text_box", assertCmdZDoesNothingInTheAppWhileFocusIsInATextBox);
    test("test_cmd_z_calls_preventDefault_only_when_the_app_handles_the_key", assertCmdZCallsPreventDefaultOnlyWhenTheAppHandlesTheKey);
}

describe("undo redo keys", registerUndoRedoKeyTests);
