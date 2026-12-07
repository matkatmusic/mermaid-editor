import '../../../tests/replacePageElements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge, EditorGraph } from '../../model/editorTypes.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
async function loadTopBarModules() {
    // const { phonePath, state } = await import('../../app/state.ts');
    const { getPhonePath, getState } = await import('../../app/state.ts');
    const phonePath = getPhonePath();
    const state = getState();
    const { buildTopBarHtml } = await import('./phoneTopBarHtml.ts');
    return { phonePath, state, buildTopBarHtml };
}

function buildOneRootEdges(): Edge[] {
    return [['A', 'B']];
}

function buildTwoRootEdges(): Edge[] {
    return [['A', 'B'], ['C', 'B']];
}

function buildEmptyGraph() {
    return { nodes: new Map() } as unknown as EditorGraph;
}

function buildTwoRootGraph() {
    return { nodes: new Map([['A', {}], ['B', {}], ['C', {}]]) } as unknown as EditorGraph;
}

async function resetTopBarState() {
    const { phonePath, state } = await loadTopBarModules();
    phonePath.length = 0;
    state.phoneStartNodeId = null;
    state.phoneFocusNodeId = null;
    state.filteredRouteView = null;
}

function isButtonDisabled(html: string, dataAttribute: string) {
    return html.includes(`${dataAttribute} disabled>`);
}

async function assertAllThreeButtonsDisabledWhenNothingHasHappened() {
    // Scenario: no clicks, no start, no rows: every button has nothing to do.
    await resetTopBarState();
    const { buildTopBarHtml } = await loadTopBarModules();
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 0);
    assert.ok(isButtonDisabled(html, 'data-undo'));
    assert.ok(isButtonDisabled(html, 'data-reset-decisions'));
    assert.ok(isButtonDisabled(html, 'data-write-path'));
}

async function assertUndoAndResetEnabledWhenADecisionWasClicked() {
    // Scenario: one clicked decision gives Undo and Reset an action.
    await resetTopBarState();
    const { phonePath, buildTopBarHtml } = await loadTopBarModules();
    phonePath.push('A');
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 0);
    assert.ok(!isButtonDisabled(html, 'data-undo'));
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    await resetTopBarState();
}

async function assertWritePathEnabledWhenThereAreRows() {
    // Scenario: one or more rows give Write path an action.
    await resetTopBarState();
    const { buildTopBarHtml } = await loadTopBarModules();
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 1);
    assert.ok(!isButtonDisabled(html, 'data-write-path'));
}

async function assertResetDisabledForAChosenStartWhenThereIsOneStartBlock() {
    // Scenario: with one start block, a chosen start changes nothing on screen.
    await resetTopBarState();
    const { state, buildTopBarHtml } = await loadTopBarModules();
    state.phoneStartNodeId = 'A';
    const html = buildTopBarHtml(buildOneRootEdges(), buildTwoRootGraph(), 0);
    assert.ok(isButtonDisabled(html, 'data-reset-decisions'));
    await resetTopBarState();
}

async function assertResetEnabledForAChosenStartWhenThereAreTwoStartBlocks() {
    // Scenario: with two start blocks, a chosen start changes the screen, so Reset has an action.
    await resetTopBarState();
    const { state, buildTopBarHtml } = await loadTopBarModules();
    state.phoneStartNodeId = 'A';
    const html = buildTopBarHtml(buildTwoRootEdges(), buildTwoRootGraph(), 0);
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    assert.ok(isButtonDisabled(html, 'data-undo'));
    await resetTopBarState();
}

async function assertResetEnabledWhenAFocusNodeIsSet() {
    // Scenario: a focused block gives Reset an action.
    await resetTopBarState();
    const { state, buildTopBarHtml } = await loadTopBarModules();
    state.phoneFocusNodeId = 'A';
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 0);
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    await resetTopBarState();
}

async function assertDownstreamViewBackAndResetWhenTheViewLimitsEdits() {
    // Scenario: a limiting downstream view with an empty click history: Reset on, Undo off.
    await resetTopBarState();
    const { state, buildTopBarHtml } = await loadTopBarModules();
    state.filteredRouteView = { kind: 'downstream', clickedIds: ['A'], clickHistory: [] } as never;
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 0);
    assert.ok(isButtonDisabled(html, 'data-undo'));
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    await resetTopBarState();
}

async function assertUndoEnabledWhenTheDownstreamViewHasClickHistory() {
    // Scenario: a limiting downstream view with click history gives Undo an action.
    await resetTopBarState();
    const { state, buildTopBarHtml } = await loadTopBarModules();
    state.filteredRouteView = { kind: 'downstream', clickedIds: ['A'], clickHistory: [['A']] } as never;
    const html = buildTopBarHtml(buildOneRootEdges(), buildEmptyGraph(), 0);
    assert.ok(!isButtonDisabled(html, 'data-undo'));
    await resetTopBarState();
}

test('test_buildTopBarHtml_disables_all_three_buttons_when_nothing_has_happened', assertAllThreeButtonsDisabledWhenNothingHasHappened);
test('test_buildTopBarHtml_enables_undo_and_reset_when_a_decision_was_clicked', assertUndoAndResetEnabledWhenADecisionWasClicked);
test('test_buildTopBarHtml_enables_write_path_when_there_are_rows', assertWritePathEnabledWhenThereAreRows);
test('test_buildTopBarHtml_keeps_reset_disabled_for_a_chosen_start_when_there_is_one_start_block', assertResetDisabledForAChosenStartWhenThereIsOneStartBlock);
test('test_buildTopBarHtml_enables_reset_for_a_chosen_start_when_there_are_two_start_blocks', assertResetEnabledForAChosenStartWhenThereAreTwoStartBlocks);
test('test_buildTopBarHtml_enables_reset_when_a_focus_node_is_set', assertResetEnabledWhenAFocusNodeIsSet);
test('test_buildTopBarHtml_uses_the_downstream_view_back_and_reset_when_the_view_limits_edits', assertDownstreamViewBackAndResetWhenTheViewLimitsEdits);
test('test_buildTopBarHtml_enables_undo_when_the_downstream_view_has_click_history', assertUndoEnabledWhenTheDownstreamViewHasClickHistory);
