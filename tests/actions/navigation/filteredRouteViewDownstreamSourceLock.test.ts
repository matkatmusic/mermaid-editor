import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks, SERVER_PORT } from '../../browser-harness.ts';
// import { executeExpression, waitMilliseconds } from '../../cdp.ts';
import { executeExpression, waitForExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { isActionMenuItemDisabled } from '../../action-menu-helpers.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender } from '../../filtered-route-view-helpers.ts';
import { dispatchMouseClickOnFilterNode, isSourceReadOnly, selectBlock, loadFullDiagramAndSelectDownstreamView } from './filtered-route-view-downstream-helpers.ts';

async function assertDownstreamViewRefusesToRemoveASelectedBlockThatAnotherRuleBlocks() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_END');
    // assert.equal(await isDisabled('[data-action="remove"]'), true);
    assert.equal(await isActionMenuItemDisabled('remove'), true);
}

async function assertInspectorButtonsAreEnabledWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await selectBlock('Q_ASK');
    // assert.equal(await isDisabled('[data-action="remove"]'), false);
    assert.equal(await isActionMenuItemDisabled('remove'), false);
}

async function assertFirstFilterClickDisablesTheRefusedButtons() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    // The first filter click selects no block, so the menu has no remove item yet.
    await selectBlock('Q_ASK');
    // assert.equal(await isDisabled('[data-action="remove"]'), true);
    assert.equal(await isActionMenuItemDisabled('remove'), true);
}

async function assertSourceEditorAcceptsTypingWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    assert.equal(await isSourceReadOnly(), false);
}

async function assertFirstFilterClickLocksTheSourceEditor() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    assert.equal(await isSourceReadOnly(), true);
}

async function assertBackToNoFilterUnlocksTheSourceEditor() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    assert.equal(await isSourceReadOnly(), false);
}

async function assertResetButtonUnlocksTheSourceEditor() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickAndWaitForRender('#resetDownstreamViewBtn');
    assert.equal(await isSourceReadOnly(), false);
}

async function assertExportWithNoFilterLeavesTheSourceEditorUnlocked() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/downstream-export.mmd`, { method: 'PUT', body: getFilteredRouteViewSource() });
    await executeExpression("loadDiagram('downstream-export.mmd')");
    // await waitMilliseconds(500);
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await executeExpression("document.getElementById('exportAllPathsBtn').click()");
    // await waitMilliseconds(1500);
    await waitForExpression("document.getElementById('status').textContent === 'Wrote 2 paths'");
    assert.equal(await executeExpression("document.getElementById('status').textContent"), 'Wrote 2 paths');
    assert.equal(await isSourceReadOnly(), false);
}

function registerFilteredRouteViewDownstreamSourceLockSuite() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_downstream_view_refuses_to_remove_a_selected_block_that_another_rule_blocks', assertDownstreamViewRefusesToRemoveASelectedBlockThatAnotherRuleBlocks);
    test('test_inspector_buttons_are_enabled_with_no_filter', assertInspectorButtonsAreEnabledWithNoFilter);
    test('test_first_filter_click_disables_the_refused_buttons', assertFirstFilterClickDisablesTheRefusedButtons);
    test('test_source_editor_accepts_typing_with_no_filter', assertSourceEditorAcceptsTypingWithNoFilter);
    test('test_first_filter_click_locks_the_source_editor', assertFirstFilterClickLocksTheSourceEditor);
    test('test_back_to_no_filter_unlocks_the_source_editor', assertBackToNoFilterUnlocksTheSourceEditor);
    test('test_reset_button_unlocks_the_source_editor', assertResetButtonUnlocksTheSourceEditor);
    test('test_export_with_no_filter_leaves_the_source_editor_unlocked', assertExportWithNoFilterLeavesTheSourceEditorUnlocked);
}

describe('filtered_route_view_downstream_source_lock', registerFilteredRouteViewDownstreamSourceLockSuite);
