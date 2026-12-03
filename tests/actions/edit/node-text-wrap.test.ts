import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { SEARCH_FIXTURE } from "../../fixtures.ts";
import { clickNodeWithMouse, KeyName, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const OLD_TEXT = "a word here";
const WRAPS = [
    ["`", "`word`"], ["'", "'word'"], ['"', '"word"'], ["[", "[word]"], ["{", "{word}"], ["(", "(word)"], ["|", "|word|"],
] as const;

// The selection is "word" by default; a start equal to the end is a caret.
async function prepareTextBox(boxId: string, selectionStart = 2, selectionEnd = 6) {
    await resetEditorFixture();
    await setEditorSource(SEARCH_FIXTURE);
    await clickNodeWithMouse("B_MIDDLE");
    await executeExpression(`(() => {
        const box = document.getElementById('${boxId}');
        box.value = '${OLD_TEXT}';
        box.focus();
        box.setSelectionRange(${selectionStart}, ${selectionEnd});
    })()`);
}

async function typeCharacter(character: string) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", text: character, key: character });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: character });
}

function readTextBox(boxId = "nodeTextInput") {
    return executeExpression<string>(`document.getElementById('${boxId}').value`);
}

function readSelectedText() {
    return executeExpression<string>("nodeTextInput.value.slice(nodeTextInput.selectionStart, nodeTextInput.selectionEnd)");
}

for (const [character, wrappedWord] of WRAPS) {
    test(`test_typing_${character}_surrounds_the_selected_text_and_keeps_it_selected`, async () => {
        await prepareTextBox("nodeTextInput");
        await typeCharacter(character);
        assert.equal(await readTextBox(), `a ${wrappedWord} here`);
        assert.equal(await readSelectedText(), "word");
    });
}

test("test_a_second_key_wraps_the_selected_text_again", async () => {
    await prepareTextBox("nodeTextInput");
    await typeCharacter("[");
    await typeCharacter("(");
    assert.equal(await readTextBox(), "a [(word)] here");
});

test("test_with_no_selected_text_the_character_is_typed_one_time", async () => {
    await prepareTextBox("nodeTextInput", 2, 2);
    await typeCharacter("[");
    assert.equal(await readTextBox(), "a [word here");
});

test("test_one_undo_removes_the_wrap", async () => {
    await prepareTextBox("nodeTextInput");
    await typeCharacter("(");
    await executeExpression("document.execCommand('undo')");
    assert.equal(await readTextBox(), OLD_TEXT);
});

test("test_the_notes_box_replaces_the_selected_text_as_before", async () => {
    await prepareTextBox("nodeNotesInput");
    await typeCharacter("(");
    assert.equal(await readTextBox("nodeNotesInput"), "a ( here");
});

test("test_tab_saves_the_wrapped_text_with_the_present_quote_code", async () => {
    await prepareTextBox("nodeTextInput");
    await typeCharacter('"');
    await pressKey(KeyName.Tab);
    assert.ok((await executeExpression<string>("codeBox.value")).includes("a #quot;word#quot; here"));
});

test("test_leaving_the_box_saves_the_wrapped_text", async () => {
    await prepareTextBox("nodeTextInput");
    await typeCharacter("(");
    await executeExpression("nodeTextInput.blur()");
    await executeExpression("window.editorActionPromise");
    assert.ok((await executeExpression<string>("codeBox.value")).includes("a (word) here"));
});
