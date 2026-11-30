import { test } from "node:test";
import assert from "node:assert/strict";
// import { registerBrowserHooks } from "../../browser-harness.ts";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, waitForEditorAction, waitForExpression } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction, waitForExpression } from "../../cdp.ts";
// import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
// import { clickNodeWithMouse, KeyName, pressKey } from "../../real-input.ts";
import { clickNodeWithMouse, KeyName, Modifier, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const THREE_BLOCKS = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';

// A load starts a new history. setEditorSource types the text, so it adds a history step.
async function openThreeBlocks() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: THREE_BLOCKS });
    await executeAndWaitForRender(() => executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`));
}

async function placeCaretAtEndOfBody() {
    const bodyLength = (await readBodyText()).length;
    await executeExpression(`codeBox.focus(); codeBox.setSelectionRange(${bodyLength}, ${bodyLength})`);
}

async function waitForTypingBurstEnd() {
    await waitForExpression("state.typingBurstTimer === undefined");
    await waitForEditorAction();
}

async function typeAtEndOfDrawer(text: string) {
    await placeCaretAtEndOfBody();
    await send("Input.insertText", { text });
    await waitForTypingBurstEnd();
}

// One key for each character, with no pause between the keys.
async function typeKeysAtEndOfDrawer(text: string) {
    await placeCaretAtEndOfBody();
    for (const character of text)
        await send("Input.insertText", { text: character });
}

function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}

async function pressCommandZInDrawer() {
    await executeExpression("codeBox.focus()");
    await pressKey(KeyName.Z, Modifier.Meta);
}

function readBodyText() {
    return executeExpression<string>("codeBox.value.split('\\n%%%%====')[0]");
}

function readIsBlockDrawn(id: string) {
    return executeExpression<boolean>(`!!document.querySelector('#diagram [id*="flowchart-${id}-"]')`);
}

async function startAfterRemovingB() {
    // await resetEditorFixture();
    // await setEditorSource(THREE_BLOCKS);
    await openThreeBlocks();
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
    // await resetEditorFixture();
    // await setEditorSource(THREE_BLOCKS);
    await openThreeBlocks();
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: true });
});

test("test_the_undo_button_is_available_after_typing_in_the_drawer", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    assert.deepEqual(await readDisabledStates(), { undo: false, redo: true });
});

test("test_the_undo_button_puts_back_the_text_from_before_the_typing", async () => {
    await openThreeBlocks();
    const textBefore = await readBodyText();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    await clickHistoryButton("editorUndoBtn");
    assert.equal(await readBodyText(), textBefore);
    assert.equal(await readIsBlockDrawn("B_D"), false);
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: false });
});

test("test_the_redo_button_puts_back_the_typed_text", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    const typedText = await readBodyText();
    await clickHistoryButton("editorUndoBtn");
    assert.equal(await readIsBlockDrawn("B_D"), false);
    await clickHistoryButton("editorRedoBtn");
    assert.equal(await readBodyText(), typedText);
    assert.equal(await readIsBlockDrawn("B_D"), true);
});

test("test_a_typing_burst_of_many_keys_gives_one_history_step", async () => {
    await openThreeBlocks();
    await typeKeysAtEndOfDrawer('\n  B_D["D"]');
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 2);
});

test("test_an_unreadable_typing_burst_gives_no_history_step", async () => {
    await openThreeBlocks();
    await typeKeysAtEndOfDrawer('\n  B_D[');
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 1);
    assert.deepEqual(await readDisabledStates(), { undo: true, redo: true });
});

test("test_one_undo_puts_back_the_text_from_before_a_typing_burst", async () => {
    await openThreeBlocks();
    const textBefore = await readBodyText();
    await typeKeysAtEndOfDrawer('\n  B_D["D"]');
    await waitForTypingBurstEnd();
    await clickHistoryButton("editorUndoBtn");
    assert.equal(await readBodyText(), textBefore);
});

test("test_undo_during_a_typing_burst_puts_back_the_text_from_before_that_burst", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    const textBeforeSecondBurst = await readBodyText();
    await typeKeysAtEndOfDrawer('\n  B_E["E"]');
    await clickHistoryButton("editorUndoBtn");
    assert.equal(await readBodyText(), textBeforeSecondBurst);
});

test("test_an_edit_during_a_typing_burst_keeps_the_typed_text_as_its_own_step", async () => {
    await openThreeBlocks();
    await typeKeysAtEndOfDrawer('\n  B_D["D"]');
    // The typed line break leaves an empty line at the end, and a write of the text drops it.
    const typedText = (await readBodyText()).trimEnd();
    await clickNodeWithMouse("B_B");
    await executeExpression("codeBox.blur()");
    await pressKey(KeyName.Delete);
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 3);
    await clickHistoryButton("editorUndoBtn");
    assert.equal(await readBodyText(), typedText);
});

test("test_a_load_during_a_typing_burst_starts_a_new_history", async () => {
    await openThreeBlocks();
    await typeKeysAtEndOfDrawer('\n  B_D["D"]');
    await openThreeBlocks();
    await waitForTypingBurstEnd();
    assert.equal(await readHistoryLength(), 1);
});

test("test_command_z_in_the_drawer_after_a_header_undo_keeps_the_file_text", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    await clickHistoryButton("editorUndoBtn");
    const textAfterUndo = await executeExpression("codeBox.value");
    await pressCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterUndo);
});

test("test_command_z_in_the_drawer_after_a_header_redo_keeps_the_file_text", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    await clickHistoryButton("editorUndoBtn");
    await clickHistoryButton("editorRedoBtn");
    const textAfterRedo = await executeExpression("codeBox.value");
    await pressCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterRedo);
});

test("test_command_z_in_the_drawer_after_an_edit_keeps_the_file_text", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    await clickNodeWithMouse("B_D");
    await executeExpression("codeBox.blur()");
    await pressKey(KeyName.Delete);
    await waitForEditorAction();
    const textAfterDelete = await executeExpression("codeBox.value");
    await pressCommandZInDrawer();
    assert.equal(await executeExpression("codeBox.value"), textAfterDelete);
});
test("test_the_first_undo_with_unreadable_text_in_the_drawer_removes_only_that_text", async () => {
    await openThreeBlocks();
    await typeAtEndOfDrawer('\n  B_D["D"]');
    // A write of the text drops the empty line at the end.
    const goodText = (await readBodyText()).trimEnd();
    const goodIndex = await executeExpression("state.editorHistoryIndex");
    await typeAtEndOfDrawer('\n  B_E[');
    await clickHistoryButton("editorUndoBtn");
    assert.equal((await readBodyText()).trimEnd(), goodText);
    assert.equal(await executeExpression("state.editorHistoryIndex"), goodIndex);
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
