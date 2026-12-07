import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browserHarness.ts';
import { executeAndWaitForRender, executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, setEditorSource } from '../../../tests/editorHelpers.ts';

function getTwoDecisionsSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_FIRST{"First decision"}\n  Q_CHOICE_FIRST_YES["Yes"]\n  Q_SECOND{"Second decision"}\n  Q_CHOICE_SECOND_YES["Yes"]\n  B_START --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_YES --> Q_SECOND\n  Q_SECOND --> Q_CHOICE_SECOND_YES';
}

function executeNextDecisionButtonClick(): Promise<unknown> {
    return executeExpression("document.getElementById('nextDecisionBtn').click()");
}

async function test_moveToDecision_next_button_selects_the_second_decision(): Promise<void> {
    // Scenario: a click on the next button moves the selection and the counter to the second decision.
    await resetEditorFixture();
    await setEditorSource(getTwoDecisionsSource());
    await executeAndWaitForRender(executeNextDecisionButtonClick);
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), 'Q_SECOND');
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '2 / 2');
}

async function test_moveToDecision_next_button_wraps_to_the_first_decision(): Promise<void> {
    // Scenario: a click on the next button at the last decision wraps to the first decision.
    await resetEditorFixture();
    await setEditorSource(getTwoDecisionsSource());
    await executeAndWaitForRender(executeNextDecisionButtonClick);
    await executeAndWaitForRender(executeNextDecisionButtonClick);
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), 'Q_FIRST');
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '1 / 2');
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_moveToDecision_next_button_selects_the_second_decision', test_moveToDecision_next_button_selects_the_second_decision);
    test('test_moveToDecision_next_button_wraps_to_the_first_decision', test_moveToDecision_next_button_wraps_to_the_first_decision);
}

if (import.meta.main) {
    main();
}
