import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { dispatchMouseClickOnNode } from '../../real-input.ts';
import { triggerInspectorAction } from '../../inspectorHelpers.ts';
import { getTallChainSource, resetEditorToSource, executeButtonClick, setMainViewScrollTop, readSelectedId, measureVerticalOffsetFromPaneCenter } from './select-after-remove-setup.ts';

function getTallQuestionSource(): string {
    return getTallChainSource() + '\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  B_14 --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES';
}

function getStartQuestionSource(): string {
    return 'flowchart TD\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
}

function getOneQuestionSource(): string {
    return getStartQuestionSource() + '\n  B_START["Start"]\n  B_START --> Q_ASK';
}

// Disabled: a choice cannot be removed alone.
// test.skip('test_remove_choice_selects_the_question', async () => {
async function assertRemoveChoiceSelectsTheQuestion() {
    await resetEditorToSource(getOneQuestionSource());
    await dispatchMouseClickOnNode('Q_CHOICE_ASK_NO');
    // await executeButtonClick('removeChoiceBtn');
    // await executeExpression(`document.querySelector('[data-action="remove-choice"]').click()`);
    // await waitForEditorAction();
    await triggerInspectorAction('remove-choice');
    assert.equal(await readSelectedId(), 'Q_ASK');
}

async function assertRemoveChoicesSelectsAndCentersTheQuestion() {
    await resetEditorToSource(getTallQuestionSource());
    await dispatchMouseClickOnNode('Q_ASK');
    await setMainViewScrollTop(0);
    // await executeExpression(`document.querySelector('[data-action="remove-choices"]').click()`);
    // await waitForEditorAction();
    await triggerInspectorAction('remove-choices');
    assert.equal(await readSelectedId(), 'Q_ASK');
    assert.ok(await measureVerticalOffsetFromPaneCenter('Q_ASK') < 5);
}

async function assertRemoveQuestionSelectsTheParentOfTheQuestion() {
    await resetEditorToSource(getOneQuestionSource());
    await dispatchMouseClickOnNode('Q_ASK');
    await executeButtonClick('removeQuestionBtn');
    await executeButtonClick('confirmRemoveQuestionBtn');
    assert.equal(await readSelectedId(), 'B_START');
}

async function assertRemoveStartQuestionSelectsTheSuccessorThatStaysOnTheKeptPath() {
    await resetEditorToSource(getStartQuestionSource());
    await dispatchMouseClickOnNode('Q_ASK');
    await executeButtonClick('removeQuestionBtn');
    await executeButtonClick('nextRemovalPathBtn');
    await executeButtonClick('confirmRemoveQuestionBtn');
    assert.equal(await readSelectedId(), 'B_NO');
}

function registerSelectAfterRemoveQuestionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_choice_selects_the_question', assertRemoveChoiceSelectsTheQuestion);
    test('test_remove_choices_selects_and_centers_the_question', assertRemoveChoicesSelectsAndCentersTheQuestion);
    test('test_remove_question_selects_the_parent_of_the_question', assertRemoveQuestionSelectsTheParentOfTheQuestion);
    test('test_remove_start_question_selects_the_successor_that_stays_on_the_kept_path', assertRemoveStartQuestionSelectsTheSuccessorThatStaysOnTheKeptPath);
}

describe('select after remove question', registerSelectAfterRemoveQuestionTests);
