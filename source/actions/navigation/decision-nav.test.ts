import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, setEditorSource } from '../../../tests/editor-helpers.ts';

function getTwoDecisionsSource() {
    return 'flowchart TD\n  B_START["Start"]\n  Q_FIRST{"First decision"}\n  Q_CHOICE_FIRST_YES["Yes"]\n  Q_SECOND{"Second decision"}\n  Q_CHOICE_SECOND_YES["Yes"]\n  B_START --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_YES --> Q_SECOND\n  Q_SECOND --> Q_CHOICE_SECOND_YES';
}

async function assertDecisionCounterShowsFirstDecisionWhenNoneIsCurrent() {
    // Scenario: a diagram with two decisions shows "1 / 2" after it loads.
    await resetEditorFixture();
    await setEditorSource(getTwoDecisionsSource());
    assert.equal(await executeExpression("document.getElementById('decisionCounter').textContent"), '1 / 2');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_updateDecisionCounter_shows_the_first_decision_when_none_is_current', assertDecisionCounterShowsFirstDecisionWhenNoneIsCurrent);
}

if (import.meta.main) {
    main();
}
