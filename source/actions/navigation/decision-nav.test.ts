import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeAndWaitForRender, executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, setEditorSource } from '../../../tests/editor-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_DECISIONS_SOURCE = 'flowchart TD\n  B_START["Start"]\n  Q_FIRST{"First decision"}\n  Q_CHOICE_FIRST_YES["Yes"]\n  Q_SECOND{"Second decision"}\n  Q_CHOICE_SECOND_YES["Yes"]\n  B_START --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_YES --> Q_SECOND\n  Q_SECOND --> Q_CHOICE_SECOND_YES';

test('test_updateDecisionCounter_shows_the_first_decision_when_none_is_current', async () => {
    // Scenario: a diagram with two decisions shows "1 / 2" after it loads.
    await resetEditorFixture();
    await setEditorSource(TWO_DECISIONS_SOURCE);
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '1 / 2');
});

test('test_moveToDecision_next_button_selects_the_second_decision', async () => {
    // Scenario: a click on the next button moves the selection and the counter to the second decision.
    await resetEditorFixture();
    await setEditorSource(TWO_DECISIONS_SOURCE);
    await executeAndWaitForRender(() => executeExpression("document.getElementById('nextDecisionBtn').click()"));
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), 'Q_SECOND');
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '2 / 2');
});

test('test_moveToDecision_next_button_wraps_to_the_first_decision', async () => {
    // Scenario: a click on the next button at the last decision wraps to the first decision.
    await resetEditorFixture();
    await setEditorSource(TWO_DECISIONS_SOURCE);
    await executeAndWaitForRender(() => executeExpression("document.getElementById('nextDecisionBtn').click()"));
    await executeAndWaitForRender(() => executeExpression("document.getElementById('nextDecisionBtn').click()"));
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), 'Q_FIRST');
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '1 / 2');
});
