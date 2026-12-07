import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForTwoFrames } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { getChooseNoSelector, getLoopSource, getRevertToNoSelector, getSecondDecisionSource, getTwoStartSource,dispatchMouseClickOnBlock, isPhoneButtonDisabled, readJson, readPathLabel, readPhoneIds, dispatchPhoneClick, enableOnePathView, enableOnePathViewAtLastPath } from './filtered-route-view-phone-helpers.ts';

async function assertPhoneViewShowsTheChoicesOfTheShownPath() {
    await enableOnePathView();
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_YES']);
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneViewStartsAtTheFirstBlockOfTheShownPath() {
    await enableOnePathView();
    assert.equal((await readPhoneIds('[data-node-id]'))[0], 'B_START');
}

async function assertNextPathButtonMovesThePhoneViewToTheSamePath() {
    await enableOnePathView();
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_NO']);
    assert.ok((await readPhoneIds('[data-node-id]')).includes('B_NO'));
}

async function assertPhoneViewFollowsAPathThatAnswersOneDecisionTwice() {
    await enableOnePathView(getLoopSource());
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_LOOP_A', 'Q_CHOICE_LOOP_B', 'Q_CHOICE_LOOP_EXIT']);
    assert.equal(await readErrorLog(), '');
}

async function assertClickOnAMainViewBlockKeepsThePhoneViewOnTheShownPath() {
    await enableOnePathView();
    await dispatchMouseClickOnBlock('B_START');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_YES']);
}

async function assertPhoneClickOnABlockOutsideTheViewRaisesNoError() {
    await enableOnePathView();
    // await executeExpression("window.capturedErrors = []; window.addEventListener('error', (event) => window.capturedErrors.push(String(event.message)));");
    await executeExpression("window.capturedErrors = []; window.addEventListener('error', (event) => window.capturedErrors.push(String(event.message))); window.addEventListener('unhandledrejection', (event) => window.capturedErrors.push(String(event.reason)));");
    // The phone shows only drawn blocks, so the row for a hidden block is made by hand.
    await executeExpression("(() => { const row = document.createElement('div'); row.className = 'phone-block'; row.dataset.nodeId = 'B_NO'; document.getElementById('phoneDiagram').append(row); row.click(); })()");
    // await waitMilliseconds(500);
    await waitForTwoFrames();
    // assert.deepEqual(await readJson('window.capturedErrors'), []);
    assert.deepEqual(await readJson<string[]>('window.capturedErrors'), []);
}

async function assertPhoneChoiceTapInAViewMovesTheMainViewToThatPath() {
    await enableOnePathView();
    // The next-decision button opens Q_ASK in the phone, with a button for each choice.
    await dispatchMouseClickAndWaitForRender('#nextDecisionBtn');
    await dispatchPhoneClick(getChooseNoSelector());
    assert.equal(await readPathLabel(), 'Path 0x01');
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneRevertTapInAViewMovesTheMainViewToThatPath() {
    await enableOnePathView();
    await dispatchPhoneClick(getRevertToNoSelector());
    assert.equal(await readPathLabel(), 'Path 0x01');
    assert.ok((await readShownNodeIds()).includes('B_NO'));
    assert.equal(await readErrorLog(), '');
}

// test('test_phone_undo_tap_in_the_one_path_view_keeps_the_shown_path', async () => {
//     await enableOnePathView();
//     await dispatchPhoneClick('[data-undo]');
//     assert.equal(await readPathLabel(), 'Path 0x00');
//     assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_YES']);
//     assert.equal(await readErrorLog(), '');
// });

// test('test_phone_reset_tap_in_the_one_path_view_keeps_the_shown_path', async () => {
//     await enableOnePathView();
//     await dispatchPhoneClick('[data-reset-decisions]');
//     assert.equal(await readPathLabel(), 'Path 0x00');
//     assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_YES']);
//     assert.equal(await readErrorLog(), '');
// });

async function assertPhoneUndoInTheOnePathViewSetsTheLastAnsweredDigitTo0() {
    await enableOnePathViewAtLastPath();
    await dispatchPhoneClick('[data-undo]');
    assert.equal(await readPathLabel(), 'Path 0x010');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_NO', 'Q_CHOICE_SECOND_A']);
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneResetInTheOnePathViewSetsEveryDigitTo0() {
    await enableOnePathViewAtLastPath();
    await dispatchPhoneClick('[data-reset-decisions]');
    assert.equal(await readPathLabel(), 'Path 0x000');
    assert.deepEqual(await readPhoneIds('.phone-choice-chosen'), ['Q_CHOICE_ASK_YES']);
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneUndoInTheOnePathViewSkipsADecisionWhoseDigitIs0() {
    await enableOnePathView(getSecondDecisionSource());
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readPathLabel(), 'Path 0x010');
    await dispatchPhoneClick('[data-undo]');
    assert.equal(await readPathLabel(), 'Path 0x000');
    assert.equal(await readErrorLog(), '');
}

async function assertPhoneUndoIsGreyedOutInTheOnePathViewWhenEveryDecisionDigitIs0() {
    await enableOnePathView();
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
    // Obsolete: every digit is 0, so there is nothing to reset.
    // assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), false);
    assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), true);
    assert.equal(await isPhoneButtonDisabled('[data-write-path]'), false);
}

async function assertPhoneUndoInTheOnePathViewDoesNotCountTheStartDigit() {
    await enableOnePathView(getTwoStartSource());
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readPathLabel(), 'Path 0x10');
    assert.equal(await isPhoneButtonDisabled('[data-undo]'), true);
    assert.equal(await isPhoneButtonDisabled('[data-reset-decisions]'), false);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_phone_view_shows_the_choices_of_the_shown_path', assertPhoneViewShowsTheChoicesOfTheShownPath);
    test('test_phone_view_starts_at_the_first_block_of_the_shown_path', assertPhoneViewStartsAtTheFirstBlockOfTheShownPath);
    test('test_next_path_button_moves_the_phone_view_to_the_same_path', assertNextPathButtonMovesThePhoneViewToTheSamePath);
    test('test_phone_view_follows_a_path_that_answers_one_decision_twice', assertPhoneViewFollowsAPathThatAnswersOneDecisionTwice);
    test('test_click_on_a_main_view_block_keeps_the_phone_view_on_the_shown_path', assertClickOnAMainViewBlockKeepsThePhoneViewOnTheShownPath);
    test('test_phone_click_on_a_block_outside_the_view_raises_no_error', assertPhoneClickOnABlockOutsideTheViewRaisesNoError);
    test('test_phone_choice_tap_in_a_view_moves_the_main_view_to_that_path', assertPhoneChoiceTapInAViewMovesTheMainViewToThatPath);
    test('test_phone_revert_tap_in_a_view_moves_the_main_view_to_that_path', assertPhoneRevertTapInAViewMovesTheMainViewToThatPath);
    registerUndoAndResetTests();
}

function registerUndoAndResetTests() {
    test('test_phone_undo_in_the_one_path_view_sets_the_last_answered_digit_to_0', assertPhoneUndoInTheOnePathViewSetsTheLastAnsweredDigitTo0);
    test('test_phone_reset_in_the_one_path_view_sets_every_digit_to_0', assertPhoneResetInTheOnePathViewSetsEveryDigitTo0);
    test('test_phone_undo_in_the_one_path_view_skips_a_decision_whose_digit_is_0', assertPhoneUndoInTheOnePathViewSkipsADecisionWhoseDigitIs0);
    test('test_phone_undo_is_greyed_out_in_the_one_path_view_when_every_decision_digit_is_0', assertPhoneUndoIsGreyedOutInTheOnePathViewWhenEveryDecisionDigitIs0);
    test('test_phone_undo_in_the_one_path_view_does_not_count_the_start_digit', assertPhoneUndoInTheOnePathViewDoesNotCountTheStartDigit);
}

if (import.meta.main) {
    main();
}
