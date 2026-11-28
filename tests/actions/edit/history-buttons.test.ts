import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForEditorAction, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { clickNodeWithMouse, KeyName, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const THREE_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';

async function startAfterRemovingB() {
    await resetEditorFixture();
    await setEditorSource(THREE_BLOCKS);
    await clickNodeWithMouse("B_B");
    await pressKey(KeyName.Delete);
    await waitForEditorAction();
}

async function clickHistoryButton(buttonId: string) {
    await executeExpression(`document.getElementById('${buttonId}').click()`);
    await waitForEditorAction();
}

async function readDisabledStates(): Promise<{ undo: boolean; redo: boolean }> {
    return JSON.parse(await executeExpression<string>("JSON.stringify({ undo: document.getElementById('editorUndoBtn').disabled, redo: document.getElementById('editorRedoBtn').disabled })"));
}

test("test_undo_and_redo_buttons_show_one_arrow_picture_each_and_no_text", async () => {
    for (const buttonId of ["editorUndoBtn", "editorRedoBtn"]) {
        assert.equal(await executeExpression(`document.querySelectorAll('#${buttonId} > svg').length`), 1, buttonId);
        assert.equal(await executeExpression(`document.getElementById('${buttonId}').textContent.trim()`), "", buttonId);
    }
});

test("test_undo_and_redo_buttons_sit_in_one_rounded_group", async () => {
    assert.equal(await executeExpression("[...document.getElementById('editorHistoryControls').children].map((each) => each.id).join(' ')"), "editorUndoBtn editorRedoBtn");
    assert.notEqual(await executeExpression("getComputedStyle(document.getElementById('editorHistoryControls')).borderRadius"), "0px");
});

test("test_both_history_buttons_are_unavailable_before_an_edit", async () => {
    await resetEditorFixture();
    await setEditorSource(THREE_BLOCKS);
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: true });
});

test("test_only_the_undo_button_is_available_after_an_edit", async () => {
    await startAfterRemovingB();
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
});

test("test_only_the_redo_button_is_available_after_the_one_edit_is_undone", async () => {
    await startAfterRemovingB();
    await clickHistoryButton("editorUndoBtn");
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: false });
});

test("test_an_unavailable_history_button_is_dimmed", async () => {
    await startAfterRemovingB();
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('editorUndoBtn')).opacity"), "1");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('editorRedoBtn')).opacity"), "0.35");
});

test("test_export_all_paths_leaves_the_history_buttons_as_they_were", async () => {
    await startAfterRemovingB();
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
});
