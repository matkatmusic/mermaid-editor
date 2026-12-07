import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { openEditorDrawer } from '../../../tests/editor-helpers.ts';
import { readErrorLog } from '../../../tests/filtered-route-view-helpers.ts';
import { getChooseNoSelector, getRevertToNoSelector,dispatchMouseClickOnBlock, readJson, dispatchPhoneClick, enableDownstreamView, enableOnePathView } from '../../../tests/actions/navigation/filtered-route-view-phone-helpers.ts';

async function assertOnePathChoiceTapSetsTheDecisionDigit() {
    // Scenario: in the one-path view a tap on the second choice sets the digit of its decision to 1.
    await enableOnePathView();
    await dispatchPhoneClick(getRevertToNoSelector());
    assert.equal(await readJson<number>('filteredRouteView.decisionDigits.Q_ASK'), 1);
    assert.equal(await readErrorLog(), '');
}

async function assertOnePathResetTapEmptiesTheDecisionDigits() {
    // Scenario: in the one-path view a tap on Reset decisions sets every digit back to 0.
    await enableOnePathView();
    await dispatchPhoneClick(getRevertToNoSelector());
    await dispatchPhoneClick('[data-reset-decisions]');
    // The drawing after the reset writes the first choice, 0, for each decision on the path.
    assert.deepEqual(await readJson<object>('filteredRouteView.decisionDigits'), { Q_ASK: 0 });
    assert.equal(await readErrorLog(), '');
}

async function assertDownstreamChoiceTapAddsTheChoiceToTheClickList() {
    // Scenario: in the downstream view a tap on a choice adds that choice to the filter clicks.
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('Q_ASK');
    await dispatchPhoneClick(getChooseNoSelector());
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), ['Q_ASK', 'Q_CHOICE_ASK_NO']);
    assert.equal(await readErrorLog(), '');
}

async function assertDownstreamUndoTapEmptiesAOneClickList() {
    // Scenario: in the downstream view a tap on Undo removes the only filter click.
    await enableDownstreamView();
    await dispatchMouseClickOnBlock('B_START');
    await dispatchPhoneClick('[data-undo]');
    assert.deepEqual(await readJson<string[]>('filteredRouteView.clickedIds'), []);
    assert.equal(await readErrorLog(), '');
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_executePhoneTapInFilteredRouteView_one_path_choice_tap_sets_the_decision_digit', assertOnePathChoiceTapSetsTheDecisionDigit);
    test('test_executePhoneTapInFilteredRouteView_one_path_reset_tap_empties_the_decision_digits', assertOnePathResetTapEmptiesTheDecisionDigits);
    test('test_executePhoneTapInFilteredRouteView_downstream_choice_tap_adds_the_choice_to_the_click_list', assertDownstreamChoiceTapAddsTheChoiceToTheClickList);
    test('test_executePhoneTapInFilteredRouteView_downstream_undo_tap_empties_a_one_click_list', assertDownstreamUndoTapEmptiesAOneClickList);
}

if (import.meta.main) {
    main();
}
