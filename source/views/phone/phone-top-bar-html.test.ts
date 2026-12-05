import '../../../tests/replace-page-elements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge, EditorGraph } from '../../model/editor-types.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
const { phonePath, state } = await import('../../app/state.ts');
const { buildTopBarHtml } = await import('./phone-top-bar-html.ts');

const oneRootEdges: Edge[] = [['A', 'B']];
const twoRootEdges: Edge[] = [['A', 'B'], ['C', 'B']];
const emptyGraph = { nodes: new Map() } as unknown as EditorGraph;
const twoRootGraph = { nodes: new Map([['A', {}], ['B', {}], ['C', {}]]) } as unknown as EditorGraph;

function resetTopBarState() {
    phonePath.length = 0;
    state.phoneStartNodeId = null;
    state.phoneFocusNodeId = null;
    state.filteredRouteView = null;
}

function isButtonDisabled(html: string, dataAttribute: string) {
    return html.includes(`${dataAttribute} disabled>`);
}

test('test_buildTopBarHtml_disables_all_three_buttons_when_nothing_has_happened', () => {
    // Scenario: no clicks, no start, no rows: every button has nothing to do.
    resetTopBarState();
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 0);
    assert.ok(isButtonDisabled(html, 'data-undo'));
    assert.ok(isButtonDisabled(html, 'data-reset-decisions'));
    assert.ok(isButtonDisabled(html, 'data-write-path'));
});

test('test_buildTopBarHtml_enables_undo_and_reset_when_a_decision_was_clicked', () => {
    // Scenario: one clicked decision gives Undo and Reset an action.
    resetTopBarState();
    phonePath.push('A');
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 0);
    assert.ok(!isButtonDisabled(html, 'data-undo'));
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    resetTopBarState();
});

test('test_buildTopBarHtml_enables_write_path_when_there_are_rows', () => {
    // Scenario: one or more rows give Write path an action.
    resetTopBarState();
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 1);
    assert.ok(!isButtonDisabled(html, 'data-write-path'));
});

test('test_buildTopBarHtml_keeps_reset_disabled_for_a_chosen_start_when_there_is_one_start_block', () => {
    // Scenario: with one start block, a chosen start changes nothing on screen.
    resetTopBarState();
    state.phoneStartNodeId = 'A';
    const html = buildTopBarHtml(oneRootEdges, twoRootGraph, 0);
    assert.ok(isButtonDisabled(html, 'data-reset-decisions'));
    resetTopBarState();
});

test('test_buildTopBarHtml_enables_reset_for_a_chosen_start_when_there_are_two_start_blocks', () => {
    // Scenario: with two start blocks, a chosen start changes the screen, so Reset has an action.
    resetTopBarState();
    state.phoneStartNodeId = 'A';
    const html = buildTopBarHtml(twoRootEdges, twoRootGraph, 0);
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    assert.ok(isButtonDisabled(html, 'data-undo'));
    resetTopBarState();
});

test('test_buildTopBarHtml_enables_reset_when_a_focus_node_is_set', () => {
    // Scenario: a focused block gives Reset an action.
    resetTopBarState();
    state.phoneFocusNodeId = 'A';
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 0);
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    resetTopBarState();
});

test('test_buildTopBarHtml_uses_the_downstream_view_back_and_reset_when_the_view_limits_edits', () => {
    // Scenario: a limiting downstream view with an empty click history: Reset on, Undo off.
    resetTopBarState();
    state.filteredRouteView = { kind: 'downstream', clickedIds: ['A'], clickHistory: [] } as never;
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 0);
    assert.ok(isButtonDisabled(html, 'data-undo'));
    assert.ok(!isButtonDisabled(html, 'data-reset-decisions'));
    resetTopBarState();
});

test('test_buildTopBarHtml_enables_undo_when_the_downstream_view_has_click_history', () => {
    // Scenario: a limiting downstream view with click history gives Undo an action.
    resetTopBarState();
    state.filteredRouteView = { kind: 'downstream', clickedIds: ['A'], clickHistory: [['A']] } as never;
    const html = buildTopBarHtml(oneRootEdges, emptyGraph, 0);
    assert.ok(!isButtonDisabled(html, 'data-undo'));
    resetTopBarState();
});
