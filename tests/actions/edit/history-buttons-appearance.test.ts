import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { openThreeBlocksThenRemoveBlockB } from "./history-buttons-helpers.ts";

async function assertUndoAndRedoButtonsShowOneArrowPictureEachAndNoText() {
    for (const buttonId of ["editorUndoBtn", "editorRedoBtn"]) {
        assert.equal(await executeExpression(`document.querySelectorAll('#${buttonId} > svg').length`), 1, buttonId);
        assert.equal(await executeExpression(`document.getElementById('${buttonId}').textContent.trim()`), "", buttonId);
    }
}

async function assertUndoAndRedoButtonsSitInOneRoundedGroup() {
    assert.equal(await executeExpression("[...document.getElementById('editorHistoryControls').children].map((each) => each.id).join(' ')"), "editorUndoBtn editorRedoBtn");
    assert.notEqual(await executeExpression("getComputedStyle(document.getElementById('editorHistoryControls')).borderRadius"), "0px");
}

async function assertAnUnavailableHistoryButtonIsDimmed() {
    await openThreeBlocksThenRemoveBlockB();
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('editorUndoBtn')).opacity"), "1");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('editorRedoBtn')).opacity"), "0.35");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_undo_and_redo_buttons_show_one_arrow_picture_each_and_no_text", assertUndoAndRedoButtonsShowOneArrowPictureEachAndNoText);
    test("test_undo_and_redo_buttons_sit_in_one_rounded_group", assertUndoAndRedoButtonsSitInOneRoundedGroup);
    test("test_an_unavailable_history_button_is_dimmed", assertAnUnavailableHistoryButtonIsDimmed);
}

if (import.meta.main) {
    main();
}
