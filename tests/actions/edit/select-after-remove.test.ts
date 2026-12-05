import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from '../../editor-helpers.ts';
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from '../../real-input.ts';
import { triggerInspectorAction } from '../../inspector-helpers.ts';

// A diagram that is much taller than the main view.
function getTallChainSource(): string {
    let source = 'flowchart TD\n';
    for (let index = 1; index <= 14; index++) {
        source += `  B_${index}["Block ${index}"]\n`;
    }
    for (let index = 1; index <= 13; index++) {
        source += `  B_${index} --> B_${index + 1}`;
        if (index < 13) {
            source += '\n';
        }
    }
    return source;
}

function getTallQuestionSource(): string {
    return getTallChainSource() + '\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  B_14 --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES';
}

// B_X has two parents. The text lists B_LONG_2 first; the shortest route to B_X goes through B_SHORT.
function getTwoParentsSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_LONG["Long"]\n  Q_CHOICE_ASK_SHORT["Short"]\n  B_LONG_1["Long one"]\n  B_LONG_2["Long two"]\n  B_SHORT["Short block"]\n  B_X["X"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_LONG --> B_LONG_1 --> B_LONG_2 --> B_X\n  Q_ASK --> Q_CHOICE_ASK_SHORT --> B_SHORT --> B_X';
}

function getStartQuestionSource(): string {
    return 'flowchart TD\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_YES["Yes"]\n  Q_CHOICE_ASK_NO["No"]\n  B_YES["Yes end"]\n  B_NO["No end"]\n  Q_ASK --> Q_CHOICE_ASK_YES --> B_YES\n  Q_ASK --> Q_CHOICE_ASK_NO --> B_NO';
}

function getOneQuestionSource(): string {
    return getStartQuestionSource() + '\n  B_START["Start"]\n  B_START --> Q_ASK';
}

async function resetEditorToSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
}

async function executeButtonClick(id: string) {
    await executeExpression(`document.getElementById('${id}').click()`);
    await waitForEditorAction();
}

function setMainViewScrollTop(top: number) {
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

async function assertRemoveBlockSelectsTheParent() {
    await resetEditorToSource(getTallChainSource());
    await dispatchMouseClickOnNode('B_7');
    await executeButtonClick('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_6');
}

async function assertRemoveBlockCentersTheParentAfterTheRedraw() {
    await resetEditorToSource(getTallChainSource());
    await dispatchMouseClickOnNode('B_7');
    await setMainViewScrollTop(0);
    await executeButtonClick('removeBlockBtn');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_6') < 5);
}

async function assertRemoveBlockSelectsTheParentOnThePhonePath() {
    await resetEditorToSource(getTwoParentsSource());
    await dispatchMouseClickOnNode('B_X');
    await executeButtonClick('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_SHORT');
}

async function assertRemoveBlockSelectsTheFirstParentInTheTextWithNoClickedPath() {
    await resetEditorToSource(getTwoParentsSource());
    await selectEditorNode('B_X');
    await executeButtonClick('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_LONG_2');
}

async function assertRemoveBlockWithNoParentSelectsAndCentersTheChild() {
    await resetEditorToSource(getTallChainSource());
    await dispatchMouseClickOnNode('B_1');
    await setMainViewScrollTop(100000);
    await executeButtonClick('removeBlockBtn');
    assert.equal(await readSelectedId(), 'B_2');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_2') < 5);
}

async function assertDeleteKeySelectsAndCentersTheParent() {
    await resetEditorToSource(getTallChainSource());
    await dispatchMouseClickOnNode('B_7');
    await setMainViewScrollTop(0);
    await dispatchKeyPress(KeyName.Delete);
    assert.equal(await readSelectedId(), 'B_6');
    assert.ok(await measureVerticalOffsetFromPaneCenter('B_6') < 5);
}

async function assertDeleteKeyWithTwoBlocksSelectsTheNearestParentThatStays() {
    await resetEditorToSource(getTallChainSource());
    await dispatchMouseClickOnNode('B_6');
    await dispatchMouseClickOnNode('B_7', Modifier.Meta);
    await dispatchKeyPress(KeyName.Delete);
    assert.equal(await readSelectedId(), 'B_5');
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

function registerSelectAfterRemoveTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_block_selects_the_parent', assertRemoveBlockSelectsTheParent);
    test('test_remove_block_centers_the_parent_after_the_redraw', assertRemoveBlockCentersTheParentAfterTheRedraw);
    test('test_remove_block_selects_the_parent_on_the_phone_path', assertRemoveBlockSelectsTheParentOnThePhonePath);
    test('test_remove_block_selects_the_first_parent_in_the_text_with_no_clicked_path', assertRemoveBlockSelectsTheFirstParentInTheTextWithNoClickedPath);
    test('test_remove_block_with_no_parent_selects_and_centers_the_child', assertRemoveBlockWithNoParentSelectsAndCentersTheChild);
    test('test_delete_key_selects_and_centers_the_parent', assertDeleteKeySelectsAndCentersTheParent);
    test('test_delete_key_with_two_blocks_selects_the_nearest_parent_that_stays', assertDeleteKeyWithTwoBlocksSelectsTheNearestParentThatStays);
    test('test_remove_choice_selects_the_question', assertRemoveChoiceSelectsTheQuestion);
    test('test_remove_choices_selects_and_centers_the_question', assertRemoveChoicesSelectsAndCentersTheQuestion);
    test('test_remove_question_selects_the_parent_of_the_question', assertRemoveQuestionSelectsTheParentOfTheQuestion);
    test('test_remove_start_question_selects_the_successor_that_stays_on_the_kept_path', assertRemoveStartQuestionSelectsTheSuccessorThatStaysOnTheKeptPath);
}

describe('select after remove', registerSelectAfterRemoveTests);
