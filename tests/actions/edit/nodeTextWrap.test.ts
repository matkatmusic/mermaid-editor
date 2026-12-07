import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

function getOldText() {
    return "a word here";
}

function getWraps() {
    return [
        ["`", "`word`"], ["'", "'word'"], ['"', '"word"'], ["[", "[word]"], ["{", "{word}"], ["(", "(word)"], ["|", "|word|"],
    ] as const;
}

// The selection is "word" by default; a start equal to the end is a caret.
async function setUpTextBox(boxId: string, selectionStart = 2, selectionEnd = 6) {
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    await dispatchMouseClickOnNode("B_MIDDLE");
    await executeExpression(`(() => {
        const box = document.getElementById('${boxId}');
        box.value = '${getOldText()}';
        box.focus();
        box.setSelectionRange(${selectionStart}, ${selectionEnd});
    })()`);
}

async function sendCharacter(character: string) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", text: character, key: character });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: character });
}

function readTextBox(boxId = "nodeTextInput") {
    return executeExpression<string>(`document.getElementById('${boxId}').value`);
}

function readSelectedText() {
    return executeExpression<string>("nodeTextInput.value.slice(nodeTextInput.selectionStart, nodeTextInput.selectionEnd)");
}

function createTypingTestBody(character: string, wrappedWord: string) {
    return async function assertTypingWrapsTheSelectedText() {
        await setUpTextBox("nodeTextInput");
        await sendCharacter(character);
        assert.equal(await readTextBox(), `a ${wrappedWord} here`);
        assert.equal(await readSelectedText(), "word");
    };
}

async function assertASecondKeyWrapsTheSelectedTextAgain() {
    await setUpTextBox("nodeTextInput");
    await sendCharacter("[");
    await sendCharacter("(");
    assert.equal(await readTextBox(), "a [(word)] here");
}

async function assertWithNoSelectedTextTheCharacterIsTypedOneTime() {
    await setUpTextBox("nodeTextInput", 2, 2);
    await sendCharacter("[");
    assert.equal(await readTextBox(), "a [word here");
}

async function assertOneUndoRemovesTheWrap() {
    await setUpTextBox("nodeTextInput");
    await sendCharacter("(");
    await executeExpression("document.execCommand('undo')");
    assert.equal(await readTextBox(), getOldText());
}

async function assertTheNotesBoxReplacesTheSelectedTextAsBefore() {
    await setUpTextBox("nodeNotesInput");
    await sendCharacter("(");
    assert.equal(await readTextBox("nodeNotesInput"), "a ( here");
}

async function assertTabSavesTheWrappedTextWithThePresentQuoteCode() {
    await setUpTextBox("nodeTextInput");
    await sendCharacter('"');
    await dispatchKeyPress(KeyName.Tab);
    assert.ok((await executeExpression<string>("codeBox.value")).includes("a #quot;word#quot; here"));
}

async function assertLeavingTheBoxSavesTheWrappedText() {
    await setUpTextBox("nodeTextInput");
    await sendCharacter("(");
    await executeExpression("nodeTextInput.blur()");
    await executeExpression("window.editorActionPromise");
    assert.ok((await executeExpression<string>("codeBox.value")).includes("a (word) here"));
}

function registerTypingTests() {
    for (const [character, wrappedWord] of getWraps()) {
        test(`test_typing_${character}_surrounds_the_selected_text_and_keeps_it_selected`, createTypingTestBody(character, wrappedWord));
    }
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerTypingTests();
    test("test_a_second_key_wraps_the_selected_text_again", assertASecondKeyWrapsTheSelectedTextAgain);
    test("test_with_no_selected_text_the_character_is_typed_one_time", assertWithNoSelectedTextTheCharacterIsTypedOneTime);
    test("test_one_undo_removes_the_wrap", assertOneUndoRemovesTheWrap);
    test("test_the_notes_box_replaces_the_selected_text_as_before", assertTheNotesBoxReplacesTheSelectedTextAsBefore);
    test("test_tab_saves_the_wrapped_text_with_the_present_quote_code", assertTabSavesTheWrappedTextWithThePresentQuoteCode);
    test("test_leaving_the_box_saves_the_wrapped_text", assertLeavingTheBoxSavesTheWrappedText);
}

if (import.meta.main) {
    main();
}
