import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { triggerHistoryButtonClick, openThreeBlocks, readBodyText, readHistoryLength, insertTextAtEndOfDrawer, insertEachCharacterAtEndOfDrawer, waitForTypingBurstEnd } from "./history-buttons-helpers.ts";

async function assertUndoDuringATypingBurstPutsBackTheTextFromBeforeThatBurst() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    const textBeforeSecondBurst = await readBodyText();
    await insertEachCharacterAtEndOfDrawer('\n  B_E["E"]');
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readBodyText(), textBeforeSecondBurst);
}

async function assertAnEditDuringATypingBurstKeepsTheTypedTextAsItsOwnStep() {
    await openThreeBlocks();
    await insertEachCharacterAtEndOfDrawer('\n  B_D["D"]');
    // The typed line break leaves an empty line at the end, and a write of the text drops it.
    const typedText = (await readBodyText()).trimEnd();
    await dispatchMouseClickOnNode("B_B");
    await executeExpression("codeBox.blur()");
    await dispatchKeyPress(KeyName.Delete);
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 3);
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal(await readBodyText(), typedText);
}

async function assertALoadDuringATypingBurstStartsANewHistory() {
    await openThreeBlocks();
    await insertEachCharacterAtEndOfDrawer('\n  B_D["D"]');
    await openThreeBlocks();
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 1);
}

async function assertTheFirstUndoWithUnreadableTextInTheDrawerRemovesOnlyThatText() {
    await openThreeBlocks();
    await insertTextAtEndOfDrawer('\n  B_D["D"]');
    // A write of the text drops the empty line at the end.
    const goodText = (await readBodyText()).trimEnd();
    const goodIndex = await executeExpression("state.editorHistoryIndex");
    await insertTextAtEndOfDrawer('\n  B_E[');
    await triggerHistoryButtonClick("editorUndoBtn");
    assert.equal((await readBodyText()).trimEnd(), goodText);
    assert.equal(await executeExpression("state.editorHistoryIndex"), goodIndex);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_undo_during_a_typing_burst_puts_back_the_text_from_before_that_burst", assertUndoDuringATypingBurstPutsBackTheTextFromBeforeThatBurst);
    test("test_an_edit_during_a_typing_burst_keeps_the_typed_text_as_its_own_step", assertAnEditDuringATypingBurstKeepsTheTypedTextAsItsOwnStep);
    test("test_a_load_during_a_typing_burst_starts_a_new_history", assertALoadDuringATypingBurstStartsANewHistory);
    test("test_the_first_undo_with_unreadable_text_in_the_drawer_removes_only_that_text", assertTheFirstUndoWithUnreadableTextInTheDrawerRemovesOnlyThatText);
}

if (import.meta.main) {
    main();
}
