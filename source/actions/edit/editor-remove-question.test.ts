import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../../tests/cdp.ts';
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../../tests/editor-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

const QUESTION_WITH_TWO_CHOICES = 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
const QUESTION_WITHOUT_CHOICES = 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  B_START --> Q_ASK';

async function pressButton(id: string) {
    await executeExpression(`document.getElementById('${id}').click()`);
    await waitForEditorAction();
}

test('test_remove_question_with_choices_starts_a_removal_preview_on_the_first_choice', async () => {
    // Scenario: removing a question with choices waits for the user to pick the choice to keep.
    await resetEditorFixture();
    await setEditorSource(QUESTION_WITH_TWO_CHOICES);
    // select the question, then click Remove question.
    await selectEditorNode('Q_ASK');
    await pressButton('removeQuestionBtn');
    // the removal waits on the first choice and the source keeps the question.
    const pendingRemoval = await executeExpression<{ questionId: string; choices: string[]; index: number }>('JSON.parse(JSON.stringify(state.pendingRemoval))');
    assert.deepEqual(pendingRemoval, { questionId: 'Q_ASK', choices: ['Q_CHOICE_ASK_YES', 'Q_CHOICE_ASK_NO'], index: 0 });
    assert.ok((await executeExpression<string>('codeBox.value')).includes('Q_ASK{"Ask"}'));
});

test('test_remove_question_without_choices_removes_the_question_at_once', async () => {
    // Scenario: a question with no choices has nothing to pick, so it goes away right away.
    await resetEditorFixture();
    await setEditorSource(QUESTION_WITHOUT_CHOICES);
    // select the question, then click Remove question.
    await selectEditorNode('Q_ASK');
    await pressButton('removeQuestionBtn');
    // the source no longer has the question.
    assert.ok(!(await executeExpression<string>('codeBox.value')).includes('Q_ASK{"Ask"}'));
});
