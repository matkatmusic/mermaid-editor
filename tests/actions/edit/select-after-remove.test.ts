import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { clickNodeWithMouse, KeyName, Modifier, pressKey } from '../../real-input.ts';
import { clickInspectorAction } from '../../inspector-helpers.ts';

registerBrowserHooks(import.meta.url, openEditorDrawer);

// A diagram that is much taller than the main view.
const TALL_CHAIN = 'flowchart TD\n' + Array.from({ length: 14 }, (_, index) => `  B_${index + 1}["Block ${index + 1}"]`).join('\n') + '\n' + Array.from({ length: 13 }, (_, index) => `  B_${index + 1} --> B_${index + 2}`).join('\n');
const TALL_QUESTION = TALL_CHAIN + '\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  B_14 --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES';
// B_X has two parents. The text lists B_LONG_2 first; the shortest route to B_X goes through B_SHORT.
const TWO_PARENTS = 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_LONG["Long"]\n  Q_CHOICE_ASK_SHORT["Short"]\n  B_LONG_1["Long one"]\n  B_LONG_2["Long two"]\n  B_SHORT["Short block"]\n  B_X["X"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_LONG --> B_LONG_1 --> B_LONG_2 --> B_X\n  Q_ASK --> Q_CHOICE_ASK_SHORT --> B_SHORT --> B_X';
const START_QUESTION = 'flowchart TD\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
const ONE_QUESTION = START_QUESTION + '\n  B_START["Start"]\n  B_START --> Q_ASK';

async function startRemoveTest(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}

async function pressButton(id: string) {
    await executeExpression(`document.getElementById('${id}').click()`);
    await waitForEditorAction();
}

function scrollMainViewTo(top: number) {
    return executeExpression(`document.getElementById('output').scrollTop = ${top}`);
}

function readSelectedId() {
    return executeExpression('state.selectedEditorNodeId');
}

function measureVerticalOffsetFromPaneCenter(id: string): Promise<number> {
    return executeExpression(`(() => {
        const pane = document.getElementById('output').getBoundingClientRect();
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
        return Math.abs(node.top + node.height / 2 - (pane.top + pane.height / 2));
    })()`);
}

test('test_remove_block_selects_the_parent', async () => {
    await startRemoveTest(TALL_CHAIN);
    await clickNodeWithMouse('B_7');
    await pressButton('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_6');
});

test('test_remove_block_centers_the_parent_after_the_redraw', async () => {
    await startRemoveTest(TALL_CHAIN);
    await clickNodeWithMouse('B_7');
    await scrollMainViewTo(0);
    await pressButton('removeBlockBtn');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_6') < 5);
});

test('test_remove_block_selects_the_parent_on_the_phone_path', async () => {
    await startRemoveTest(TWO_PARENTS);
    await clickNodeWithMouse('B_X');
    await pressButton('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_SHORT');
});

test('test_remove_block_selects_the_first_parent_in_the_text_with_no_clicked_path', async () => {
    await startRemoveTest(TWO_PARENTS);
    await selectEditorNode('B_X');
    await pressButton('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_LONG_2');
});

test('test_remove_block_with_no_parent_selects_and_centers_the_child', async () => {
    await startRemoveTest(TALL_CHAIN);
    await clickNodeWithMouse('B_1');
    await scrollMainViewTo(100000);
    await pressButton('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_2');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_2') < 5);
});

test('test_delete_key_selects_and_centers_the_parent', async () => {
    await startRemoveTest(TALL_CHAIN);
    await clickNodeWithMouse('B_7');
    await scrollMainViewTo(0);
    await pressKey(KeyName.Delete);
    assert.equal(await readSelectedId(), 'B_6');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_6') < 5);
});

test('test_delete_key_with_two_blocks_selects_the_nearest_parent_that_stays', async () => {
    await startRemoveTest(TALL_CHAIN);
    await clickNodeWithMouse('B_6');
    await clickNodeWithMouse('B_7', Modifier.Meta);
    await pressKey(KeyName.Delete);
    assert.equal(await readSelectedId(), 'B_5');
});

// Disabled: a choice cannot be removed alone.
// test.skip('test_remove_choice_selects_the_question', async () => {
test('test_remove_choice_selects_the_question', async () => {
    await startRemoveTest(ONE_QUESTION);
    await clickNodeWithMouse('Q_CHOICE_ASK_NO');
    // await pressButton('removeChoiceBtn');
    // await executeExpression(`document.querySelector('[data-action="remove-choice"]').click()`);
    // await waitForEditorAction();
    await clickInspectorAction('remove-choice');
    assert.equal(await readSelectedId(), 'Q_ASK');
});

test('test_remove_choices_selects_and_centers_the_question', async () => {
    await startRemoveTest(TALL_QUESTION);
    await clickNodeWithMouse('Q_ASK');
    await scrollMainViewTo(0);
    // await executeExpression(`document.querySelector('[data-action="remove-choices"]').click()`);
    // await waitForEditorAction();
    await clickInspectorAction('remove-choices');
    assert.equal(await readSelectedId(), 'Q_ASK');
    assert.ok(await measureVerticalOffsetFromPaneCenter('Q_ASK') < 5);
});

test('test_remove_question_selects_the_parent_of_the_question', async () => {
    await startRemoveTest(ONE_QUESTION);
    await clickNodeWithMouse('Q_ASK');
    await pressButton('removeQuestionBtn');
    await pressButton('confirmRemoveQuestionBtn');
    assert.equal(await readSelectedId(), 'B_START');
});

test('test_remove_start_question_selects_the_successor_that_stays_on_the_kept_path', async () => {
    await startRemoveTest(START_QUESTION);
    await clickNodeWithMouse('Q_ASK');
    await pressButton('removeQuestionBtn');
    await pressButton('nextRemovalPathBtn');
    await pressButton('confirmRemoveQuestionBtn');
    assert.equal(await readSelectedId(), 'B_NO');
});
