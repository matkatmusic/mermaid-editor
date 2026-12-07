import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { executeEditorAction, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../../tests/editor-helpers.ts";

async function assertAddBlockAfterSplicesNewBlockBetweenNodeAndSuccessor() {
    // Scenario: a block added after a node sits between that node and its old successor.
    // Steps: the source holds two blocks joined by one arrow.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B');
    // select the first block, then add a block after it.
    await selectEditorNode('B_A');
    await executeEditorAction('addBlockAfter');
    // the source links the first block to the new block, and the new block to the old successor.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> B_NEW_1'));
    assert.ok(source.includes('B_NEW_1["New block"]'));
    assert.ok(source.includes('B_NEW_1 --> B_B'));
    // the old direct arrow is gone.
    assert.ok(!source.includes('B_A --> B_B'));
}

async function assertAddQuestionAfterSplicesNewQuestionWithTwoChoicesToOldSuccessor() {
    // Scenario: a question added after a node gets a yes choice and a no choice.
    // Both choices lead to the old successor.
    // Steps: the source holds two blocks joined by one arrow.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B');
    // select the first block, then add a question after it.
    await selectEditorNode('B_A');
    await executeEditorAction('addQuestionAfter');
    // the source links the first block to the new question.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('B_A --> Q_NEW_1'));
    // both choices lead to the old successor.
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y --> B_B'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_N --> B_B'));
}

async function assertAddChoiceOnQuestionWithLabelledArrowTurnsLabelIntoChoiceBlock() {
    // Scenario: a labelled arrow from a question becomes a choice block with the same label.
    // Steps: the source holds a question with one labelled arrow to a block.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_A{{"A?"}}\n  B_B["B"]\n  Q_A -->|Yes| B_B');
    // select the question, then add a choice.
    await selectEditorNode('Q_A');
    await executeEditorAction('addChoice');
    // the source has a choice block with the label, between the question and the block.
    const source = await executeExpression<string>('codeBox.value');
    assert.ok(source.includes('Q_CHOICE_A_YES["Yes"]'));
    assert.ok(source.includes('Q_A --> Q_CHOICE_A_YES'));
    assert.ok(source.includes('Q_CHOICE_A_YES --> B_B'));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_add_block_after_splices_a_new_block_between_node_and_successor', assertAddBlockAfterSplicesNewBlockBetweenNodeAndSuccessor);
    test('test_add_question_after_splices_a_new_question_with_two_choices_to_the_old_successor', assertAddQuestionAfterSplicesNewQuestionWithTwoChoicesToOldSuccessor);
    test('test_add_choice_on_a_question_with_a_labelled_arrow_turns_the_label_into_a_choice_block', assertAddChoiceOnQuestionWithLabelledArrowTurnsLabelIntoChoiceBlock);
}

if (import.meta.main) {
    main();
}
