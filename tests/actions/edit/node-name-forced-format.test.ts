import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

async function selectBlockA() {
    const source = 'flowchart TD\n  B_A["Alpha"]\n  B_B["Beta"]\n  B_A --> B_B';
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
}

async function sendTextToNodeNameBox(text: string) {
    await executeExpression("(() => { const box = document.getElementById('nodeNameInput'); box.focus(); box.select(); })()");
    for (const character of text)
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
}

async function readNodeNameBoxValue(): Promise<string> {
    return executeExpression("document.getElementById('nodeNameInput').value");
}

async function assertTypedLowerCaseLettersShowAsCapitals() {
    await selectBlockA();
    await sendTextToNodeNameBox("abc");
    assert.equal(await readNodeNameBoxValue(), "ABC");
}

async function assertTypedSpaceShowsAsUnderscore() {
    await selectBlockA();
    await sendTextToNodeNameBox("my node");
    assert.equal(await readNodeNameBoxValue(), "MY_NODE");
}

async function assertEnterRenamesNodeToCapitalsWithUnderscores() {
    await selectBlockA();
    await sendTextToNodeNameBox("my node");
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    const source: string = await executeExpression("codeBox.value");
    assert.ok(source.includes('  B_MY_NODE["Alpha"]'), source);
    assert.ok(!source.includes("B_A["), source);
}

async function assertTypingInTheMiddleKeepsCaret() {
    await selectBlockA();
    await sendTextToNodeNameBox("ac");
    await executeExpression("(() => { const box = document.getElementById('nodeNameInput'); box.setSelectionRange(1, 1); })()");
    await send("Input.dispatchKeyEvent", { type: "char", text: "b", key: "b" });
    assert.equal(await readNodeNameBoxValue(), "ABC");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').selectionStart"), 2);
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').selectionEnd"), 2);
}

function registerNodeNameForcedFormatTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_typed_lower_case_letters_show_as_capitals_at_once", assertTypedLowerCaseLettersShowAsCapitals);
    test("test_typed_space_shows_as_an_underscore_at_once", assertTypedSpaceShowsAsUnderscore);
    test("test_enter_renames_the_node_to_capitals_with_underscores", assertEnterRenamesNodeToCapitalsWithUnderscores);
    test("test_typing_in_the_middle_keeps_the_caret_where_it_was_typed", assertTypingInTheMiddleKeepsCaret);
}

describe("node name forced format", registerNodeNameForcedFormatTests);
