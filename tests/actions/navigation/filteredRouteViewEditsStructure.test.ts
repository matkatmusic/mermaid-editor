import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { triggerInspectorAction } from '../../inspectorHelpers.ts';
import { readErrorLog, readShownEdgeIds, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { getYesNodeIds, assertShownOnFirstPath, selectBlock, setEditorSourceAndSelectOnePathView } from './filteredRouteViewEditsHelpers.ts';

async function insertStaticAfterDrawsNewBlockOnSamePath() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction('insert-static-after');
    await assertShownOnFirstPath([...getYesNodeIds(),'B_NEW_1']);
}

async function insertStaticBeforeDrawsNewBlockOnSamePath() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction('insert-static-before');
    await assertShownOnFirstPath([...getYesNodeIds(),'B_NEW_1']);
}

async function insertDecisionBeforeKeepsShownBlocks() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction('insert-decision-before');
    const shownIds = await readShownNodeIds();
    for (const id of [...getYesNodeIds(),'Q_NEW_1'])
        assert.ok(shownIds.includes(id), id);
    assert.equal(await readErrorLog(), '');
}

async function removeMiddleBlockJoinsPath() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction('remove');
    assert.ok((await readShownEdgeIds()).includes('L_Q_CHOICE_ASK_YES_B_END_0'));
    const remainingIds: string[] = [];
    for (const id of getYesNodeIds()) {
        const isRemovedBlock = id === 'B_YES';
        if (!isRemovedBlock)
            remainingIds.push(id);
    }
    await assertShownOnFirstPath(remainingIds);
}

async function executeUndoThenRedoAndDrawViewAgain() {
    await setEditorSourceAndSelectOnePathView();
    await selectBlock('B_YES');
    await triggerInspectorAction('insert-static-after');
    await executeExpression("document.getElementById('editorUndoBtn').click()");
    await waitForEditorAction();
    await assertShownOnFirstPath(getYesNodeIds());
    await executeExpression("document.getElementById('editorRedoBtn').click()");
    await waitForEditorAction();
    await assertShownOnFirstPath([...getYesNodeIds(),'B_NEW_1']);
}

function registerStructureEditTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_static_after_in_a_view_draws_the_new_block_on_the_same_path', insertStaticAfterDrawsNewBlockOnSamePath);
    test('test_insert_static_before_in_a_view_draws_the_new_block_on_the_same_path', insertStaticBeforeDrawsNewBlockOnSamePath);
    test('test_insert_decision_before_in_a_view_keeps_the_shown_blocks', insertDecisionBeforeKeepsShownBlocks);
    test('test_remove_middle_block_in_a_view_joins_the_path', removeMiddleBlockJoinsPath);
    test('test_undo_and_redo_in_a_view_draw_the_view_again', executeUndoThenRedoAndDrawViewAgain);
}

describe('filtered route view structure edits', registerStructureEditTests);
