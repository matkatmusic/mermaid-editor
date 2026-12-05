import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { triggerHistoryButtonClick, openThreeBlocks, readBodyText, readDisabledStates, readHistoryLength, readIsBlockDrawn, insertTextAtEndOfDrawer, insertEachCharacterAtEndOfDrawer, waitForTypingBurstEnd } from "./history-buttons-helpers.ts";

async function assertBothHistoryButtonsAreUnavailableBeforeAnEdit() {
    await openThreeBlocks();
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: true });
}

async function assertTheUndoButtonIsAvailableAfterTypingInTheDrawer() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
}

async function assertTheUndoButtonPutsBackTheTextFromBeforeTheTyping() {
    await openThreeBlocks();
    const textBefore = await readBodyText();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readBodyText(), textBefore);
    assert.equal(await readIsBlockDrawn("B_D"), false);
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: false });
}

async function assertTheRedoButtonPutsBackTheTypedText() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    const typedText = await readBodyText();
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readIsBlockDrawn("B_D"), false);
    await triggerHistoryButtonClick("editorRedoBtn");
    assert.equal(await readBodyText(), typedText);
    assert.equal(await readIsBlockDrawn("B_D"), true);
}

async function assertATypingBurstOfManyKeysGivesOneHistoryStep() {
    await openThreeBlocks();
    await insertEachCharacterAtEndOfDrawer('\n  B_D["D"]');
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 2);
}

async function assertAnUnreadableTypingBurstGivesNoHistoryStep() {
    await openThreeBlocks();
    await insertEachCharacterAtEndOfDrawer('\n  B_D[');
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 1);
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: true });
}

async function assertOneUndoPutsBackTheTextFromBeforeATypingBurst() {
    await openThreeBlocks();
    const textBefore = await readBodyText();
    await insertEachCharacterAtEndOfDrawer('\n  B_D["D"]');
    await waitForTypingBurstEnd();
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readBodyText(), textBefore);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_both_history_buttons_are_unavailable_before_an_edit", assertBothHistoryButtonsAreUnavailableBeforeAnEdit);
    test("test_the_undo_button_is_available_after_typing_in_the_drawer", assertTheUndoButtonIsAvailableAfterTypingInTheDrawer);
    test("test_the_undo_button_puts_back_the_text_from_before_the_typing", assertTheUndoButtonPutsBackTheTextFromBeforeTheTyping);
    test("test_the_redo_button_puts_back_the_typed_text", assertTheRedoButtonPutsBackTheTypedText);
    test("test_a_typing_burst_of_many_keys_gives_one_history_step", assertATypingBurstOfManyKeysGivesOneHistoryStep);
    test("test_an_unreadable_typing_burst_gives_no_history_step", assertAnUnreadableTypingBurstGivesNoHistoryStep);
    test("test_one_undo_puts_back_the_text_from_before_a_typing_burst", assertOneUndoPutsBackTheTextFromBeforeATypingBurst);
}

if (import.meta.main) {
    main();
}
