import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { getChooseNoSelector, getChooseYesSelector, getRevertToNoSelector,dispatchMouseClickOnBlock, loadFullDiagram, readJson, readPhoneIds, dispatchPhoneClick, enableDownstreamView } from './filtered-route-view-phone-helpers.ts';

async function assertPhoneViewInTheDownstreamViewStopsAtTheLatestClickedBlockWithItsChoicesOpen() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('Q_ASK');
    assert.deepEqual(await readPhoneIds('[data-choose]'), ['Q_CHOICE_ASK_YES', 'Q_CHOICE_ASK_NO']);
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), []);
}

async function assertDownstreamToggleWithNoFilterLeavesThePhoneViewUnchanged() {
    await loadFullDiagram();
    const before = await readPhoneIds('[data-node-id]');
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    assert.deepEqual(await readPhoneIds('[data-node-id]'), before);
}

async function assertPhoneChoiceTapInTheDownstreamViewFiltersOnThatChoice() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('Q_ASK');
    await dispatchPhoneClick(getChooseNoSelector());
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_ASK', 'Q_CHOICE_ASK_NO']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_ASK', 'Q_CHOICE_ASK_NO']);
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneChoiceTapWithNoFilterStartsTheFilter() {
    await enableDownstreamView();
    await dispatchPhoneClick(getChooseNoSelector());
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_CHOICE_ASK_NO']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_CHOICE_ASK_NO']);
}

// test('test_phone_revert_tap_with_no_filter_starts_the_filter', async () => {
//     await loadFullDiagram();
//     await dispatchPhoneClick(getChooseYesSelector());
//     await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
//     await dispatchPhoneClick(getRevertToNoSelector());
//     assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_ASK']);
// });

async function assertPhoneRevertTapInTheDownstreamViewFiltersOnItsDecision() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchPhoneClick(getRevertToNoSelector());
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_ASK']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_ASK']);
    assert.equal(await readErrorLog(), '');
}

async function assertBackAfterAPhoneRevertTapRestoresTheEarlierClickList() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchPhoneClick(getRevertToNoSelector());
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['B_YES']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['B_YES']);
}

async function assertPhoneChoiceTapOnAnEarlierDecisionSwitchesTheBranch() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchMouseClickAndWaitForRender('#nextDecisionBtn');
    await dispatchPhoneClick(getChooseNoSelector());
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_ASK', 'Q_CHOICE_ASK_NO']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_ASK', 'Q_CHOICE_ASK_NO']);
    assert.ok((await readShownNodeIds()).includes('B_NO'));
    assert.equal(await readErrorLog(), '');
}

async function assertBackAfterABranchSwitchRestoresTheDroppedClicks() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchMouseClickAndWaitForRender('#nextDecisionBtn');
    await dispatchPhoneClick(getChooseNoSelector());
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['B_YES']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['B_YES']);
}

async function assertPhoneUndoWithAFilterDoesTheViewBack() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('Q_ASK');
    await dispatchMouseClickOnBlock('B_NO');
    await dispatchPhoneClick('[data-undo]');
    // assert.deepEqual(await readJson('pathView.clickedIds'), ['Q_ASK']);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_ASK']);
}

async function assertPhoneResetWithAFilterDoesTheViewReset() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchPhoneClick('[data-reset-decisions]');
    // assert.deepEqual(await readJson('[pathView.clickedIds, pathView.clickHistory]'), [[], []]);
    assert.deepEqual(await readJson<[string[], string[][]]>('[filteredRouteView.clickedIds, filteredRouteView.clickHistory]'), [[], []]);
    // assert.equal(await executeExpression("document.getElementById('downstreamViewBtn').getAttribute('aria-pressed')"), 'true');
    assert.equal(await executeExpression("document.getElementById('filteredRouteViewSelect').value"), 'downstream');
}

async function assertPhoneUndoWithNoFilterRemovesTheLastPhoneAnswer() {
    await loadFullDiagram();
    await dispatchPhoneClick(getChooseYesSelector());
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchPhoneClick('[data-undo]');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), []);
    // assert.deepEqual(await readJson('pathView.clickedIds'), []);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), []);
}

async function assertPhoneRevertTapWithNoFilterStartsNoFilter() {
    await loadFullDiagram();
    await dispatchPhoneClick(getChooseYesSelector());
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchPhoneClick(getRevertToNoSelector());
    // assert.deepEqual(await readJson('pathView.clickedIds'), []);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), []);
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_NO']);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_phone_view_in_the_downstream_view_stops_at_the_latest_clicked_block_with_its_choices_open', assertPhoneViewInTheDownstreamViewStopsAtTheLatestClickedBlockWithItsChoicesOpen);
    test('test_downstream_toggle_with_no_filter_leaves_the_phone_view_unchanged', assertDownstreamToggleWithNoFilterLeavesThePhoneViewUnchanged);
    test('test_phone_choice_tap_in_the_downstream_view_filters_on_that_choice', assertPhoneChoiceTapInTheDownstreamViewFiltersOnThatChoice);
    test('test_phone_choice_tap_with_no_filter_starts_the_filter', assertPhoneChoiceTapWithNoFilterStartsTheFilter);
    test('test_phone_revert_tap_in_the_downstream_view_filters_on_its_decision', assertPhoneRevertTapInTheDownstreamViewFiltersOnItsDecision);
    test('test_back_after_a_phone_revert_tap_restores_the_earlier_click_list', assertBackAfterAPhoneRevertTapRestoresTheEarlierClickList);
    test('test_phone_choice_tap_on_an_earlier_decision_switches_the_branch', assertPhoneChoiceTapOnAnEarlierDecisionSwitchesTheBranch);
    test('test_back_after_a_branch_switch_restores_the_dropped_clicks', assertBackAfterABranchSwitchRestoresTheDroppedClicks);
    test('test_phone_undo_with_a_filter_does_the_view_back', assertPhoneUndoWithAFilterDoesTheViewBack);
    test('test_phone_reset_with_a_filter_does_the_view_reset', assertPhoneResetWithAFilterDoesTheViewReset);
    test('test_phone_undo_with_no_filter_removes_the_last_phone_answer', assertPhoneUndoWithNoFilterRemovesTheLastPhoneAnswer);
    test('test_phone_revert_tap_with_no_filter_starts_no_filter', assertPhoneRevertTapWithNoFilterStartsNoFilter);
}

if (import.meta.main) {
    main();
}
