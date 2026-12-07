import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { replaceLineAndTypeNewTextThenTab, assertTypingInNodeTextThenTabUpdatesSourceAndDiagram } from "./nodeTextRealTabHelpers.ts";

async function assertTypeInNodeTextAndPressTabWritesNewTextIntoSource() {
    // Scenario: the helper types new text into a node, presses Tab, and the source holds the new text.
    await assertTypingInNodeTextThenTabUpdatesSourceAndDiagram("B_MIDDLE", "Halfway", 'B_MIDDLE["Halfway"]');
    assert.ok((await executeExpression<string>("codeBox.value")).includes('B_MIDDLE["Halfway"]'));
}

async function assertReplaceLineAndTypeNewTextThenTabWritesNewTextIntoSource() {
    // Scenario: the helper swaps a source line, types new text, presses Tab, and the source changes.
    await replaceLineAndTypeNewTextThenTab("B_MIDDLE", '  B_MIDDLE["Middle"]', '  B_MIDDLE["Middle"]', "item[i]");
    assert.ok((await executeExpression<string>("codeBox.value")).includes('B_MIDDLE["item[i]"]'));
}

function registerNodeTextRealTabHelpersTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_type_in_node_text_and_press_tab_writes_the_new_text_into_the_source", assertTypeInNodeTextAndPressTabWritesNewTextIntoSource);
    test("test_replace_line_and_type_new_text_then_tab_writes_the_new_text_into_the_source", assertReplaceLineAndTypeNewTextThenTabWritesNewTextIntoSource);
}

describe("node text real tab helpers", registerNodeTextRealTabHelpersTests);
