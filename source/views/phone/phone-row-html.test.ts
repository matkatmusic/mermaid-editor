import '../../../tests/replace-page-elements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge } from '../../model/editor-types.ts';

// Loaded here: a static import links the page elements before the first file replaces them.
const { buildRowHtml } = await import('./phone-row-html.ts');
const { parseEditorGraph } = await import('../../model/editor-graph-parse.ts');

const { graph } = parseEditorGraph('flowchart TD\n  Q_ONE["Question"]\n  C_A["Alpha"]\n  C_B["Beta"]\n  B_ONE["Block"]');
const edges: Edge[] = [['Q_ONE', 'C_A'], ['Q_ONE', 'C_B']];

test('test_buildRowHtml_returns_empty_text_for_an_unknown_node', () => {
    // Scenario: a row whose id is not in the graph gives no html.
    assert.equal(buildRowHtml({ status: 'block', id: 'MISSING' }, graph, edges, false), '');
});

test('test_buildRowHtml_shows_a_block_row_as_a_block', () => {
    // Scenario: a block row has the block class and no choice buttons.
    const html = buildRowHtml({ status: 'block', id: 'B_ONE' }, graph, edges, false);
    assert.ok(html.includes('class="phone-block"'));
    assert.ok(!html.includes('phone-choice'));
});

test('test_buildRowHtml_marks_a_masked_block_row_as_past', () => {
    // Scenario: a masked block row has the past class.
    const html = buildRowHtml({ status: 'block', id: 'B_ONE' }, graph, edges, true);
    assert.ok(html.includes('class="phone-block phone-block-past"'));
});

test('test_buildRowHtml_shows_a_clickable_button_for_each_choice_of_an_active_row', () => {
    // Scenario: an active row marks the question active and each choice has a choose button.
    const html = buildRowHtml({ status: 'active', id: 'Q_ONE' }, graph, edges, false);
    assert.ok(html.includes('data-active-question'));
    assert.ok(html.includes('data-choose="C_A"'));
    assert.ok(html.includes('data-choose="C_B"'));
    assert.ok(html.includes('2 choices'));
});

test('test_buildRowHtml_shows_a_past_row_with_a_chosen_and_a_declined_choice', () => {
    // Scenario: a past row with a revert index has one chosen button and one declined button that reverts.
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: ['C_B'], revertIndex: 3 };
    const html = buildRowHtml(row, graph, edges, true);
    assert.ok(html.includes('phone-decision phone-decision-past'));
    assert.ok(html.includes('phone-choice-chosen'));
    assert.ok(html.includes('data-revert="3:C_B"'));
    assert.ok(html.includes('flex:0 1 30%'));
});

test('test_buildRowHtml_disables_the_declined_choice_when_the_row_has_no_revert_index', () => {
    // Scenario: a past row without a revert index gives a disabled declined button.
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: ['C_B'] };
    const html = buildRowHtml(row, graph, edges, false);
    assert.ok(html.includes('data-node-id="C_B" disabled'));
    assert.ok(!html.includes('data-revert'));
});

test('test_buildRowHtml_shows_no_buttons_for_a_past_row_with_one_choice', () => {
    // Scenario: a past row with one choice was picked on its own, so it has no button row.
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: [] };
    const html = buildRowHtml(row, graph, [['Q_ONE', 'C_A']], false);
    assert.ok(!html.includes('phone-choice-row'));
    assert.ok(html.includes('1 choices'));
});
