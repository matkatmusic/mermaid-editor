import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { BODY, dispatchMouseClickOnAlignButton, loadSource, readAlignLines, readPressedButtons, selectBlockWithMouse } from "./node-align-helpers.ts";

async function assertAMouseClickOnJustifyLeftWritesTheAlignLineAndPressesTheButton() {
    await loadSource(BODY);
    await selectBlockWithMouse("B_START");
    await dispatchMouseClickOnAlignButton("justification", "left");
    assert.deepEqual(await readAlignLines(), ['  %% ==props==: {"blockId":"B_START","alignment":"center","justification":"left"}']);
    assert.deepEqual((await readPressedButtons()).sort(), ["center", "left"]);
}

async function assertAMouseClickOnAlignBottomKeepsTheStoredJustification() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"right"}`);
    await selectBlockWithMouse("B_START");
    await dispatchMouseClickOnAlignButton("alignment", "bottom");
    assert.deepEqual(await readAlignLines(), ['  %% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"right"}']);
}

async function assertClickingCentreInBothRowsRemovesTheAlignLine() {
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"right"}`);
    await selectBlockWithMouse("B_START");
    await dispatchMouseClickOnAlignButton("justification", "center");
    assert.deepEqual(await readAlignLines(), ['  %% ==props==: {"blockId":"B_START","alignment":"bottom","justification":"center"}']);
    await dispatchMouseClickOnAlignButton("alignment", "center");
    assert.deepEqual(await readAlignLines(), []);
    assert.deepEqual((await readPressedButtons()).sort(), ["center", "center"]);
}

async function assertUndoAndRedoOfAnAlignClickRestoreTheLineAndThePressedButtons() {
    await loadSource(BODY);
    await selectBlockWithMouse("B_START");
    await dispatchMouseClickOnAlignButton("justification", "right");
    assert.deepEqual(await readAlignLines(), ['  %% ==props==: {"blockId":"B_START","alignment":"center","justification":"right"}']);
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.deepEqual(await readAlignLines(), []);
    // An undo clears the selection, as for every other inspector edit; select the block again to read its buttons.
    await selectBlockWithMouse("B_START");
    assert.deepEqual((await readPressedButtons()).sort(), ["center", "center"]);
    await executeExpression("window.applyEditorRedo(); window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.deepEqual(await readAlignLines(), ['  %% ==props==: {"blockId":"B_START","alignment":"center","justification":"right"}']);
    await selectBlockWithMouse("B_START");
    assert.deepEqual((await readPressedButtons()).sort(), ["center", "right"]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_mouse_click_on_justify_left_writes_the_align_line_and_presses_the_button", assertAMouseClickOnJustifyLeftWritesTheAlignLineAndPressesTheButton);
    test("test_a_mouse_click_on_align_bottom_keeps_the_stored_justification", assertAMouseClickOnAlignBottomKeepsTheStoredJustification);
    test("test_clicking_centre_in_both_rows_removes_the_align_line", assertClickingCentreInBothRowsRemovesTheAlignLine);
    test("test_undo_and_redo_of_an_align_click_restore_the_line_and_the_pressed_buttons", assertUndoAndRedoOfAnAlignClickRestoreTheLineAndThePressedButtons);
}

if (import.meta.main) {
    main();
}
