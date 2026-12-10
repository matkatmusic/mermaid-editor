import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browserHarness.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editorHelpers.ts";

async function assertErrorBoxShowsTheDecisionToBlockProblem() {
    // Scenario: the user types an arrow from a decision straight to a block.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_X{"x?"}\n  B_Y["y"]\n  Q_X --> B_Y');
    // Step: the error box shows the problem with its snippet, one line below the other.
    const message: string = await executeExpression("document.getElementById('error').innerText");
    assert.ok(message.includes('Line 4: rule violation: missing Choice block between a linked Decision block and Static block.'));
    assert.ok(message.includes('Q_CHOICE_X_Y_1[""]\nQ_X --> Q_CHOICE_X_Y_1\nQ_CHOICE_X_Y_1 --> B_Y'));
}

function registerDecisionToBlockErrorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_error_box_shows_the_decision_to_block_problem_with_its_snippet", assertErrorBoxShowsTheDecisionToBlockProblem);
}

describe("decision to block error", registerDecisionToBlockErrorTests);
