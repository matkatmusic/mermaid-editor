import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { KeyName, dispatchKeyPress } from "../../real-input.ts";
import { assertTypingInNodeTextThenTabUpdatesSourceAndDiagram } from "./nodeTextRealTabHelpers.ts";

async function getBlockNodeCenter(): Promise<{ x: number; y: number }> {
    const centerJson = await executeExpression<string>(`JSON.stringify((() => {
    const node = document.querySelector('#diagram [id*="flowchart-B_MIDDLE-"]');
    node.scrollIntoView({ block: 'center', inline: 'center' });
    const rect = node.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })())`);
    return JSON.parse(centerJson);
}

async function dispatchRealDoubleClick(center: { x: number; y: number }) {
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount });
    }
}

async function dispatchCharactersOneAtATime(text: string) {
    for (const character of text)
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
}

async function executeDoubleClickAndKeyByKeyTypingScenario() {
    // Scenario: real double click opens the Node text box; keys are typed one at a time; real Tab.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    const center = await getBlockNodeCenter();
    await dispatchRealDoubleClick(center);
    assert.equal(await executeExpression("document.activeElement.id"), "nodeTextInput");
    await dispatchCharactersOneAtATime("Halfway");
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
    const codeBoxValue = await executeExpression<string>("codeBox.value");
    assert.ok(codeBoxValue.includes('B_MIDDLE["Halfway"]'));
    const diagramText = await executeExpression<string>("document.querySelector('#diagram [id*=\"flowchart-B_MIDDLE-\"]').textContent");
    assert.ok(diagramText.includes("Halfway"));
}

async function executeQuestionTypingScenario() {
    await assertTypingInNodeTextThenTabUpdatesSourceAndDiagram("Q_FIRST", "Can I pause?", 'Q_FIRST{"Can I pause?"}');
}

async function executeBlockTypingScenario() {
    await assertTypingInNodeTextThenTabUpdatesSourceAndDiagram("B_MIDDLE", "Halfway", 'B_MIDDLE["Halfway"]');
}

async function executeChoiceTypingScenario() {
    await assertTypingInNodeTextThenTabUpdatesSourceAndDiagram("Q_CHOICE_FIRST_YES", "Sure", 'Q_CHOICE_FIRST_YES["Sure"]');
}

function registerRealTabTypingTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_real_tab_after_double_click_and_key_by_key_typing_writes_the_text", executeDoubleClickAndKeyByKeyTypingScenario);
    test("test_real_tab_after_real_typing_in_node_text_writes_a_question", executeQuestionTypingScenario);
    test("test_real_tab_after_real_typing_in_node_text_writes_a_block", executeBlockTypingScenario);
    test("test_real_tab_after_real_typing_in_node_text_writes_a_choice", executeChoiceTypingScenario);
}

describe("node text real tab typing", registerRealTabTypingTests);
