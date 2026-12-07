import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
// import { executeExpression, waitMilliseconds } from '../../cdp.ts';
import { executeExpression, waitForEditorAction } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { ALL_NODE_IDS, assertViewIsOff, dispatchMouseClickOnFilterNode, readJson, readTogglePressed, renameSelectedBlock, triggerInspectorActionByName, selectBlock, loadFullDiagramAndSelectDownstreamView } from './filtered-route-view-downstream-helpers.ts';

describe('filtered route view downstream edits', registerHooksAndTests);

function registerHooksAndTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_add_choice_in_the_downstream_view_keeps_the_shown_path', test_assert_add_choice_in_the_downstream_view_keeps_the_shown_path);
    test('test_downstream_view_draws_a_block_inserted_after_the_latest_clicked_block', test_assert_downstream_view_draws_a_block_inserted_after_the_latest_clicked_block);
    test('test_downstream_view_follows_a_rename_of_a_clicked_block', test_assert_downstream_view_follows_a_rename_of_a_clicked_block);
    test('test_back_after_a_rename_restores_the_renamed_click_list', test_assert_back_after_a_rename_restores_the_renamed_click_list);
    test('test_downstream_view_turns_off_when_undo_takes_a_clicked_block_away', test_assert_downstream_view_turns_off_when_undo_takes_a_clicked_block_away);
    test('test_downstream_view_turns_off_when_the_latest_clicked_block_is_removed', test_assert_downstream_view_turns_off_when_the_latest_clicked_block_is_removed);
    test('test_downstream_view_turns_off_when_an_edit_removes_an_earlier_clicked_block', test_assert_downstream_view_turns_off_when_an_edit_removes_an_earlier_clicked_block);
    test('test_downstream_view_stays_on_until_back_restores_a_step_that_names_a_removed_block', test_assert_downstream_view_stays_on_until_back_restores_a_step_that_names_a_removed_block);
}

async function test_assert_add_choice_in_the_downstream_view_keeps_the_shown_path() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await triggerInspectorActionByName('add-choice');
    assert.deepEqual(await readJson('filteredRouteView.protectedIds'), ['B_START', 'Q_ASK']);
    assert.equal((await readShownNodeIds()).length, ALL_NODE_IDS.length + 1);
    assert.equal(await readErrorLog(), '');
}

async function test_assert_downstream_view_draws_a_block_inserted_after_the_latest_clicked_block() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await triggerInspectorActionByName('insert-static-after');
    assert.ok((await readShownNodeIds()).includes('B_NEW_1'));
    assert.equal(await readErrorLog(), '');
}

async function test_assert_downstream_view_follows_a_rename_of_a_clicked_block() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await renameSelectedBlock('AGREED');
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), ['B_AGREED']);
    assert.ok((await readShownNodeIds()).includes('B_AGREED'));
    assert.equal(await readErrorLog(), '');
}

async function test_assert_back_after_a_rename_restores_the_renamed_click_list() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickOnFilterNode('B_END');
    await selectBlock('B_YES');
    await renameSelectedBlock('AGREED');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), ['Q_ASK', 'B_AGREED']);
    assert.equal(await readErrorLog(), '');
}

async function test_assert_downstream_view_turns_off_when_undo_takes_a_clicked_block_away() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await triggerInspectorActionByName('insert-static-after');
    await dispatchMouseClickOnFilterNode('B_NEW_1');
    await executeExpression("document.getElementById('editorUndoBtn').click()");
    // await waitMilliseconds(800);
    await waitForEditorAction();
    await assertViewIsOff();
}

async function test_assert_downstream_view_turns_off_when_the_latest_clicked_block_is_removed() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await triggerInspectorActionByName('remove');
    await assertViewIsOff();
}

async function test_assert_downstream_view_turns_off_when_an_edit_removes_an_earlier_clicked_block() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickOnFilterNode('B_END');
    await selectBlock('B_YES');
    await triggerInspectorActionByName('remove');
    await assertViewIsOff();
}

async function test_assert_downstream_view_stays_on_until_back_restores_a_step_that_names_a_removed_block() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_NO');
    // A route click: only the Back history names B_NO now.
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await selectBlock('B_NO');
    await triggerInspectorActionByName('remove');
    assert.equal(await readTogglePressed(), 'true');
    assert.equal(await readErrorLog(), '');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    await assertViewIsOff();
}
