import { executeExpression, send } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import assert from "node:assert/strict";

export async function assertTypingInNodeTextThenTabUpdatesSourceAndDiagram(id: string, newText: string, expectedToken: string) {
    // Scenario: click the node, type in Node text with real keys, press Tab.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    await dispatchMouseClickOnNode(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text: newText });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    // The source has the new text.
    assert.ok((await executeExpression<string>("codeBox.value")).includes(expectedToken), expectedToken);
    // The diagram shows the new text.
    assert.ok((await executeExpression<string>(`document.querySelector('#diagram [id*="flowchart-${id}-"]').textContent`)).includes(newText));
}

export async function replaceLineAndTypeNewTextThenTab(id: string, oldLine: string, newLine: string, newText: string) {
    // Scenario: the node's old text holds "]" or "}", is edited with real typing, then the real Tab key.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource().replace(oldLine, newLine));
    await dispatchMouseClickOnNode(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text: newText });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
}
