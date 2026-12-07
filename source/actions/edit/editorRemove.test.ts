import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeEditorAction, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../../tests/editor-helpers.ts';
import { executeExpression } from '../../../tests/cdp.ts';

function getQuestionWithTwoChoicesSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
}

function getChainOfThreeBlocksSource(): string {
    return 'flowchart TD\n  B_TOP["Top"]\n  B_MIDDLE["Middle"]\n  B_END["End"]\n  B_TOP --> B_MIDDLE --> B_END';
}

async function assertRemoveBlockRemovesSelectedBlockAndJoinsItsNeighbors() {
    // Scenario: removing the middle block of a chain joins the top block to the end block.
    await resetEditorFixture();
    await setEditorSource(getChainOfThreeBlocksSource());
    // select the middle block, then remove it.
    await selectEditorNode('B_MIDDLE');
    await executeEditorAction('removeBlock');
    // the source no longer has the middle block, and the top block points at the end block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('B_MIDDLE'));
    assert.ok(source.includes('B_TOP --> B_END'));
}

async function assertRemoveChoicesRemovesEveryChoiceOfSelectedQuestion() {
    // Scenario: removing the choices of a question leaves the question and drops each choice.
    await resetEditorFixture();
    await setEditorSource(getQuestionWithTwoChoicesSource());
    // select the question, then remove its choices.
    await selectEditorNode('Q_ASK');
    await executeEditorAction('removeChoices');
    // the source has no choice and still has the question.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(!source.includes('Q_CHOICE_ASK_YES'));
    assert.ok(!source.includes('Q_CHOICE_ASK_NO'));
    assert.ok(source.includes('Q_ASK{"Ask"}'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_block_removes_the_selected_block_and_joins_its_neighbors', assertRemoveBlockRemovesSelectedBlockAndJoinsItsNeighbors);
    test('test_remove_choices_removes_every_choice_of_the_selected_question', assertRemoveChoicesRemovesEveryChoiceOfSelectedQuestion);
}

if (import.meta.main) {
    main();
}
