import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { dispatchMouseClickAndWaitForRender } from '../../filtered-route-view-helpers.ts';
import { dispatchMouseClickOnBlock, isPhoneButtonDisabled, loadFullDiagram, readJson, readPhoneIds, dispatchPhoneClick, enableDownstreamView } from './filtered-route-view-phone-helpers.ts';

async function assertRevertButtonIsDisabledWhenNoPhoneChoiceIsPicked() {
    await loadFullDiagram();
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram [data-revert]').length"), 0);
}

async function assertResetAndWritePathAreEnabledWithAFilter() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_START');
    // Obsolete: a filter can be reset, and the shown blocks can be written.
    // assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), true);
    // assert.equal(await isPhoneButtonDisabled('[data-write-path]'), true);
    assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), false);
    assert.equal(await isPhoneButtonDisabled('[data-write-path]'), false);
}

async function assertUndoDoesTheViewBackWithAFilter() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_START');
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), false);
    await dispatchPhoneClick('[data-undo]');
    // assert.deepEqual(await readJson('pathView.clickedIds'), []);
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), []);
}

async function assertViewShowsTheStartAfterBackEmptiesTheFilter() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchMouseClickAndWaitForRender('#backDownstreamViewBtn');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), []);
    assert.equal((await readPhoneIds('[data-node-id]'))[0], 'B_START');
    // Obsolete: the phone top bar is now always shown.
    // assert.equal(await executeExpression("!!document.querySelector('#phoneTopBar')"), false);
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
}

async function assertViewShowsTheStartAfterResetEmptiesTheFilter() {
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_YES');
    await dispatchMouseClickAndWaitForRender('#resetDownstreamViewBtn');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), []);
    // Obsolete: the phone top bar is now always shown.
    // assert.equal(await executeExpression("!!document.querySelector('#phoneTopBar')"), false);
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
}

async function assertFullDiagramWithNoAnswerGreysOutUndoAndResetOnly() {
    await loadFullDiagram();
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
    assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), true);
    // Obsolete: Write path is enabled whenever the phone shows a block.
    // assert.equal(await isPhoneButtonDisabled('[data-write-path]'), true);
    assert.equal(await isPhoneButtonDisabled('[data-write-path]'), false);
}

function registerPhoneTopBarTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    test('test_a_revert_button_is_disabled_when_no_phone_choice_is_picked', assertRevertButtonIsDisabledWhenNoPhoneChoiceIsPicked);

    // Obsolete: Undo is now enabled when a filter exists, because it does the view Back.
    // test('test_phone_top_bar_is_greyed_out_when_the_view_route_has_no_answered_decision', async () => {
    //     await enableDownstreamView();
    //     await dispatchMouseClickOnBlock('B_START');
    //     assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
    //     assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), true);
    // });

    // Obsolete name: Reset and Write path are now enabled here.
    // test('test_phone_reset_and_write_path_are_greyed_out_when_the_view_route_has_no_answered_decision', async () => {
    test('test_phone_reset_and_write_path_are_enabled_with_a_filter_and_no_answered_decision', assertResetAndWritePathAreEnabledWithAFilter);

    test('test_phone_undo_with_a_filter_and_no_answered_decision_does_the_view_back', assertUndoDoesTheViewBackWithAFilter);

    test('test_phone_view_shows_the_start_after_back_empties_the_filter', assertViewShowsTheStartAfterBackEmptiesTheFilter);

    test('test_phone_view_shows_the_start_after_reset_empties_the_filter', assertViewShowsTheStartAfterResetEmptiesTheFilter);

    // Obsolete name: Write path is now enabled here.
    // test('test_phone_top_bar_is_greyed_out_in_the_full_diagram_with_no_answer', async () => {
    test('test_phone_full_diagram_with_no_answer_greys_out_undo_and_reset_only', assertFullDiagramWithNoAnswerGreysOutUndoAndResetOnly);
}

describe('filtered route view phone top bar', registerPhoneTopBarTests);
