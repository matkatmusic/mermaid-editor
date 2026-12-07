import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browserHarness.ts';
import { openEditorDrawer } from '../../editorHelpers.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender } from '../../filteredRouteViewHelpers.ts';
import { getAllNodeIds, getNoNodeIds, assertShown, assertViewIsOff, dispatchMouseClickOnFilterNode, isDisabled, readJson, readTogglePressed, loadFullDiagramAndSelectDownstreamView } from './filteredRouteViewDownstreamHelpers.ts';

async function assertBackButtonUndoesTheLastFilterClick() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_NO');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    await assertShown(getAllNodeIds());
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), ['Q_ASK']);
}

async function assertBackAfterARouteClickRestoresTheEarlierClickList() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_NO');
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    await assertShown(getNoNodeIds());
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), ['Q_ASK', 'B_NO']);
}

async function assertBackWalksEachFilterStateToNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    await dispatchMouseClickOnFilterNode('B_NO');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    await assertShown(getAllNodeIds());
    assert.deepEqual(await readJson('filteredRouteView.clickedIds'), []);
    assert.equal(await isDisabled('#backDownstreamViewBtn'), true);
}

async function assertFilterClickOnTheLatestBlockAddsNoHistoryStep() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    assert.equal(await isDisabled('#backDownstreamViewBtn'), true);
}

async function assertBackButtonIsDisabledWithNoFilter() {
    await loadFullDiagramAndSelectDownstreamView();
    assert.equal(await isDisabled('#backDownstreamViewBtn'), true);
}

async function assertResetButtonDrawsTheFullDiagramAndKeepsTheToggleOn() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickAndWaitForRender('#resetDownstreamViewBtn');
    await assertShown(getAllNodeIds());
    assert.equal(await readTogglePressed(), 'true');
}

async function assertResetButtonClearsTheHistory() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    await dispatchMouseClickAndWaitForRender('#resetDownstreamViewBtn');
    assert.equal(await isDisabled('#backDownstreamViewBtn'), true);
}

async function assertDownstreamToggleOffRestoresTheFullDiagram() {
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    await assertShown(getAllNodeIds());
    await assertViewIsOff();
}

function registerDownstreamHistoryTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_back_button_undoes_the_last_filter_click', assertBackButtonUndoesTheLastFilterClick);
    test('test_back_after_a_route_click_restores_the_earlier_click_list', assertBackAfterARouteClickRestoresTheEarlierClickList);
    test('test_back_walks_each_filter_state_to_no_filter', assertBackWalksEachFilterStateToNoFilter);
    test('test_filter_click_on_the_latest_block_adds_no_history_step', assertFilterClickOnTheLatestBlockAddsNoHistoryStep);
    test('test_back_button_is_disabled_with_no_filter', assertBackButtonIsDisabledWithNoFilter);
    test('test_reset_button_draws_the_full_diagram_and_keeps_the_toggle_on', assertResetButtonDrawsTheFullDiagramAndKeepsTheToggleOn);
    test('test_reset_button_clears_the_history', assertResetButtonClearsTheHistory);
    test('test_downstream_toggle_off_restores_the_full_diagram', assertDownstreamToggleOffRestoresTheFullDiagram);
}

describe('filtered route view downstream history', registerDownstreamHistoryTests);
