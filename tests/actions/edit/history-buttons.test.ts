import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { triggerHistoryButtonClick, readDisabledStates, openThreeBlocksThenRemoveBlockB } from "./history-buttons-helpers.ts";

async function assertOnlyUndoIsAvailableAfterAnEdit() {
    await openThreeBlocksThenRemoveBlockB();
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
}

async function assertOnlyRedoIsAvailableAfterTheEditIsUndone() {
    await openThreeBlocksThenRemoveBlockB();
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: false });
}

async function assertExportAllPathsLeavesHistoryButtonsAsTheyWere() {
    await openThreeBlocksThenRemoveBlockB();
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
}

function registerHistoryButtonsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_only_the_undo_button_is_available_after_an_edit", assertOnlyUndoIsAvailableAfterAnEdit);
    test("test_only_the_redo_button_is_available_after_the_one_edit_is_undone", assertOnlyRedoIsAvailableAfterTheEditIsUndone);
    test("test_export_all_paths_leaves_the_history_buttons_as_they_were", assertExportAllPathsLeavesHistoryButtonsAsTheyWere);
}

describe("history buttons", registerHistoryButtonsTests);
