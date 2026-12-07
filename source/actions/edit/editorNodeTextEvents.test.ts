import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, send } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { getSearchFixtureSource } from "../../../tests/fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../../tests/real-input.ts";

async function selectWordInNodeTextBox() {
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    await dispatchMouseClickOnNode("B_MIDDLE");
    await executeExpression(`(() => {
        nodeTextInput.value = 'a word here';
        nodeTextInput.focus();
        nodeTextInput.setSelectionRange(2, 6);
    })()`);
}

async function assertTypingAnOpeningBracketSurroundsTheSelectedNodeText() {
    // Scenario: with "word" selected in the Node text box, the key "(" surrounds it.
    await selectWordInNodeTextBox();
    await send("Input.dispatchKeyEvent", { type: "keyDown", text: "(", key: "(" });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "(" });
    assert.equal(await executeExpression<string>("nodeTextInput.value"), "a (word) here");
}

async function assertTabInTheNodeTextBoxWritesTheTextIntoTheSource() {
    // Scenario: the Tab key in the Node text box writes the typed text into the source.
    await selectWordInNodeTextBox();
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    assert.ok((await executeExpression<string>("codeBox.value")).includes("a word here"));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_typing_an_opening_bracket_surrounds_the_selected_node_text", assertTypingAnOpeningBracketSurroundsTheSelectedNodeText);
    test("test_tab_in_the_node_text_box_writes_the_text_into_the_source", assertTabInTheNodeTextBoxWritesTheTextIntoTheSource);
}

if (import.meta.main) {
    main();
}
