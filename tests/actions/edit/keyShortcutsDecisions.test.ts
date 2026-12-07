import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";
import { initShortcutTest } from "./key-shortcuts-helpers.ts";

// Task 56
async function assertGreaterThanGoesToTheNextQuestionLikeTheRightArrowButton() {
    await initShortcutTest(getSearchFixtureSource());
    await executeExpression("document.getElementById('nextDecisionBtn').click()");
    const expected = await executeExpression("selectedEditorNodeId");
    assert.ok(expected);
    await initShortcutTest(getSearchFixtureSource());
    await dispatchKeyPress(KeyName.GreaterThan, Modifier.Shift);
    assert.equal(await executeExpression("selectedEditorNodeId"), expected);
}

async function assertLessThanGoesToThePreviousQuestionLikeTheLeftArrowButton() {
    await initShortcutTest(getSearchFixtureSource());
    for (const buttonId of ["nextDecisionBtn", "nextDecisionBtn", "previousDecisionBtn"]) {
        await executeExpression(`document.getElementById('${buttonId}').click()`);
        await waitForRender();
    }
    const expected = await executeExpression("selectedEditorNodeId");
    await initShortcutTest(getSearchFixtureSource());
    await dispatchKeyPress(KeyName.GreaterThan, Modifier.Shift);
    await dispatchKeyPress(KeyName.GreaterThan, Modifier.Shift);
    await dispatchKeyPress(KeyName.LessThan, Modifier.Shift);
    assert.equal(await executeExpression("selectedEditorNodeId"), expected);
}

async function assertGreaterThanDoesNothingWhileFocusIsInATextBox() {
    await initShortcutTest(getSearchFixtureSource());
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchKeyPress(KeyName.GreaterThan, Modifier.Shift);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_greater_than_goes_to_the_next_question_like_the_right_arrow_button", assertGreaterThanGoesToTheNextQuestionLikeTheRightArrowButton);
    test("test_less_than_goes_to_the_previous_question_like_the_left_arrow_button", assertLessThanGoesToThePreviousQuestionLikeTheLeftArrowButton);
    test("test_greater_than_does_nothing_while_focus_is_in_a_text_box", assertGreaterThanDoesNothingWhileFocusIsInATextBox);
}

if (import.meta.main) {
    main();
}
