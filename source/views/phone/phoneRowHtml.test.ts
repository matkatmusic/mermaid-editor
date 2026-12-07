import '../../../tests/replacePageElements.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Edge } from '../../model/editor-types.ts';

async function loadRowHtmlFixture() {
    // Loaded here: a static import links the page elements before the first file replaces them.
    const { buildRowHtml } = await import('./phoneRowHtml.ts');
    const { parseEditorGraph } = await import('../../model/editorGraphParse.ts');
    const { graph } = parseEditorGraph('flowchart TD\n  Q_ONE["Question"]\n  C_A["Alpha"]\n  C_B["Beta"]\n  B_ONE["Block"]');
    const edges: Edge[] = [['Q_ONE', 'C_A'], ['Q_ONE', 'C_B']];
    return { buildRowHtml, graph, edges };
}

async function assertUnknownNodeGivesEmptyText() {
    // Scenario: a row whose id is not in the graph gives no html.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    assert.equal(buildRowHtml({ status: 'block', id: 'MISSING' }, graph, edges, false), '');
}

async function assertBlockRowShowsAsBlock() {
    // Scenario: a block row has the block class and no choice buttons.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    const html = buildRowHtml({ status: 'block', id: 'B_ONE' }, graph, edges, false);
    assert.ok(html.includes('class="phone-block"'));
    assert.ok(!html.includes('phone-choice'));
}

async function assertMaskedBlockRowIsPast() {
    // Scenario: a masked block row has the past class.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    const html = buildRowHtml({ status: 'block', id: 'B_ONE' }, graph, edges, true);
    assert.ok(html.includes('class="phone-block phone-block-past"'));
}

async function assertActiveRowShowsClickableChoiceButtons() {
    // Scenario: an active row marks the question active and each choice has a choose button.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    const html = buildRowHtml({ status: 'active', id: 'Q_ONE' }, graph, edges, false);
    assert.ok(html.includes('data-active-question'));
    assert.ok(html.includes('data-choose="C_A"'));
    assert.ok(html.includes('data-choose="C_B"'));
    assert.ok(html.includes('2 choices'));
}

async function assertPastRowShowsChosenAndDeclinedChoice() {
    // Scenario: a past row with a revert index has one chosen button and one declined button that reverts.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: ['C_B'], revertIndex: 3 };
    const html = buildRowHtml(row, graph, edges, true);
    assert.ok(html.includes('phone-decision phone-decision-past'));
    assert.ok(html.includes('phone-choice-chosen'));
    assert.ok(html.includes('data-revert="3:C_B"'));
    assert.ok(html.includes('flex:0 1 30%'));
}

async function assertDeclinedChoiceIsDisabledWithoutRevertIndex() {
    // Scenario: a past row without a revert index gives a disabled declined button.
    const { buildRowHtml, graph, edges } = await loadRowHtmlFixture();
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: ['C_B'] };
    const html = buildRowHtml(row, graph, edges, false);
    assert.ok(html.includes('data-node-id="C_B" disabled'));
    assert.ok(!html.includes('data-revert'));
}

async function assertPastRowWithOneChoiceHasNoButtons() {
    // Scenario: a past row with one choice was picked on its own, so it has no button row.
    const { buildRowHtml, graph } = await loadRowHtmlFixture();
    const row = { status: 'past' as const, id: 'Q_ONE', chosenChoiceId: 'C_A', declinedChoiceIds: [] };
    const html = buildRowHtml(row, graph, [['Q_ONE', 'C_A']], false);
    assert.ok(!html.includes('phone-choice-row'));
    assert.ok(html.includes('1 choices'));
}

test('test_buildRowHtml_returns_empty_text_for_an_unknown_node', assertUnknownNodeGivesEmptyText);
test('test_buildRowHtml_shows_a_block_row_as_a_block', assertBlockRowShowsAsBlock);
test('test_buildRowHtml_marks_a_masked_block_row_as_past', assertMaskedBlockRowIsPast);
test('test_buildRowHtml_shows_a_clickable_button_for_each_choice_of_an_active_row', assertActiveRowShowsClickableChoiceButtons);
test('test_buildRowHtml_shows_a_past_row_with_a_chosen_and_a_declined_choice', assertPastRowShowsChosenAndDeclinedChoice);
test('test_buildRowHtml_disables_the_declined_choice_when_the_row_has_no_revert_index', assertDeclinedChoiceIsDisabledWithoutRevertIndex);
test('test_buildRowHtml_shows_no_buttons_for_a_past_row_with_one_choice', assertPastRowWithOneChoiceHasNoButtons);
