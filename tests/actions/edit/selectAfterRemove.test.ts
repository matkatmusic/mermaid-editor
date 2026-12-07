import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { openEditorDrawer, selectEditorNode } from '../../editor-helpers.ts';
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from '../../real-input.ts';
import { getTallChainSource, resetEditorToSource, executeButtonClick, setMainViewScrollTop, readSelectedId, measureVerticalOffsetFromPaneCenter } from './select-after-remove-setup.ts';

// B_X has two parents. The text lists B_LONG_2 first; the shortest route to B_X goes through B_SHORT.
function getTwoParentsSource(): string {
    return 'flowchart TD\n  B_START["Start"]\n  Q_ASK{"Ask"}\n  Q_CHOICE_ASK_LONG["Long"]\n  Q_CHOICE_ASK_SHORT["Short"]\n  B_LONG_1["Long one"]\n  B_LONG_2["Long two"]\n  B_SHORT["Short block"]\n  B_X["X"]\n  B_START --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_LONG --> B_LONG_1 --> B_LONG_2 --> B_X\n  Q_ASK --> Q_CHOICE_ASK_SHORT --> B_SHORT --> B_X';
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

function registerSelectAfterRemoveTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_block_selects_the_parent', assertRemoveBlockSelectsTheParent);
    test('test_remove_block_centers_the_parent_after_the_redraw', assertRemoveBlockCentersTheParentAfterTheRedraw);
    test('test_remove_block_selects_the_parent_on_the_phone_path', assertRemoveBlockSelectsTheParentOnThePhonePath);
    test('test_remove_block_selects_the_first_parent_in_the_text_with_no_clicked_path', assertRemoveBlockSelectsTheFirstParentInTheTextWithNoClickedPath);
    test('test_remove_block_with_no_parent_selects_and_centers_the_child', assertRemoveBlockWithNoParentSelectsAndCentersTheChild);
    test('test_delete_key_selects_and_centers_the_parent', assertDeleteKeySelectsAndCentersTheParent);
    test('test_delete_key_with_two_blocks_selects_the_nearest_parent_that_stays', assertDeleteKeyWithTwoBlocksSelectsTheNearestParentThatStays);
}

describe('select after remove', registerSelectAfterRemoveTests);
