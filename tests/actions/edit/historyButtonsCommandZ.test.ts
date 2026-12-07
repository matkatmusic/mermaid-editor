import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForEditorAction } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { triggerHistoryButtonClick, openThreeBlocks, dispatchCommandZInDrawer, insertTextAtEndOfDrawer } from "./historyButtonsHelpers.ts";

async function assertCommandZAfterHeaderUndoKeepsFileText() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    const textAfterUndo = await executeExpression("codeBox.value");
    await dispatchCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterUndo);
}

async function assertCommandZAfterHeaderRedoKeepsFileText() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    await triggerHistoryButtonClick("editorRedoBtn");
    const textAfterRedo = await executeExpression("codeBox.value");
    await dispatchCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterRedo);
}

async function assertCommandZAfterEditKeepsFileText() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await dispatchMouseClickOnNode("B_D");
    await executeExpression("codeBox.blur()");
    await dispatchKeyPress(KeyName.Delete);
    await waitForEditorAction();
    const textAfterDelete = await executeExpression("codeBox.value");
    await dispatchCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterDelete);
}

function registerHistoryButtonsCommandZTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_command_z_in_the_drawer_after_a_header_undo_keeps_the_file_text", assertCommandZAfterHeaderUndoKeepsFileText);
    test("test_command_z_in_the_drawer_after_a_header_redo_keeps_the_file_text", assertCommandZAfterHeaderRedoKeepsFileText);
    test("test_command_z_in_the_drawer_after_an_edit_keeps_the_file_text", assertCommandZAfterEditKeepsFileText);
}

describe("history buttons command z", registerHistoryButtonsCommandZTests);
