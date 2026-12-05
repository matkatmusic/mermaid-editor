import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

async function assertDecisionCounterShowsCurrentAndTotalNumbers() {
    // Scenario: writeDecisionCounter puts the current number and the total number in the decision counter.
    await resetEditorFixture();
    // Step: render a diagram with two decisions. The render calls writeDecisionCounter.
    await setEditorSource('flowchart TD\n  Q_FIRST{"First decision"}\n  Q_SECOND{"Second decision"}\n  Q_CHOICE_FIRST_YES["Yes"]\n  Q_FIRST --> Q_CHOICE_FIRST_YES --> Q_SECOND');
    // Step: the counter holds both numbers.
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), "1 / 2");
}

function registerDiagramIoTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_writeDecisionCounter_writes_the_current_and_total_decision_numbers", assertDecisionCounterShowsCurrentAndTotalNumbers);
}

describe("diagram io", registerDiagramIoTests);
