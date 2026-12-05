import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { isActionDisabled, loadFullDiagram, selectBlock, enableOnePathView } from './filtered-route-view-edit-rules-helpers.ts';

async function assertRemoveButtonIsDisabledForDecisionInView() {
    await enableOnePathView();
    await selectBlock('Q_ASK');
    assert.equal(await isActionDisabled('remove'), true);
}

async function assertTurningViewOnDisablesButtonsOfSelectedBlock() {
    await loadFullDiagram();
    await selectBlock('Q_ASK');
    assert.equal(await isActionDisabled('remove'), false);
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    assert.equal(await isActionDisabled('remove'), true);
}

async function assertTurningViewOffEnablesButtonsOfSelectedBlock() {
    await enableOnePathView();
    await selectBlock('Q_ASK');
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
    assert.equal(await isActionDisabled('remove'), false);
}

async function assertRemoveChoicesButtonIsDisabledInView() {
    await enableOnePathView();
    await selectBlock('Q_ASK');
    assert.equal(await isActionDisabled('remove-choices'), true);
}

async function assertAddChoiceButtonIsDisabledInOnePathView() {
    await enableOnePathView();
    await selectBlock('Q_ASK');
    assert.equal(await isActionDisabled('add-choice'), true);
}

async function assertAddStaticAfterButtonIsDisabledOnChoiceInView() {
    await enableOnePathView();
    await selectBlock('Q_CHOICE_ASK_YES');
    assert.equal(await isActionDisabled('add-static-after'), true);
    assert.equal(await isActionDisabled('insert-static-after'), false);
}

async function assertRemoveChoiceButtonIsDisabledForChoiceOnShownPath() {
    await enableOnePathView();
    await selectBlock('Q_CHOICE_ASK_YES');
    assert.equal(await isActionDisabled('remove-choice'), true);
}

async function assertDestinationRowIsHiddenInView() {
    await enableOnePathView();
    await selectBlock('B_YES');
    assert.equal(await executeExpression("document.getElementById('destinationRow').hidden"), true);
}

function registerFilteredRouteViewEditRulesButtonsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_remove_button_is_disabled_for_a_decision_in_a_view', assertRemoveButtonIsDisabledForDecisionInView);
    test('test_turning_the_view_on_disables_the_buttons_of_the_selected_block', assertTurningViewOnDisablesButtonsOfSelectedBlock);
    test('test_turning_the_view_off_enables_the_buttons_of_the_selected_block', assertTurningViewOffEnablesButtonsOfSelectedBlock);
    test('test_remove_choices_button_is_disabled_in_a_view', assertRemoveChoicesButtonIsDisabledInView);
    test('test_add_choice_button_is_disabled_in_the_one_path_view', assertAddChoiceButtonIsDisabledInOnePathView);
    test('test_add_static_after_button_is_disabled_on_a_choice_in_a_view', assertAddStaticAfterButtonIsDisabledOnChoiceInView);
    test('test_remove_choice_button_is_disabled_for_a_choice_on_the_shown_path', assertRemoveChoiceButtonIsDisabledForChoiceOnShownPath);
    test('test_destination_row_is_hidden_in_a_view', assertDestinationRowIsHiddenInView);
}

describe('filtered route view edit rules buttons', registerFilteredRouteViewEditRulesButtonsTests);
