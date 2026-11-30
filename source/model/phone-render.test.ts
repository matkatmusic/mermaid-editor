// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// const source = readFileSync(join(import.meta.dirname, "phone-render.ts"), "utf8");

// test("test_phone_render_continues_at_an_answer_that_is_a_question", () => {
//   assert.ok(source.includes("cur = isAnswerAChoice ? choicesOf(answered, edges)[0] : answered;"));
//   assert.ok(source.includes("const nextNodeId = isChoiceAQuestion ? choiceId : choicesOf(choiceId, edges)[0];"));
// });

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { buildHistoryRows, isPhoneAwaitingStartNode, isPhoneShowingHistory } from './phone-render.ts';
import type { PhoneViewState } from './phone-render.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

test('test_phone_awaits_a_start_node_with_several_start_nodes_and_no_click', () => {
    // Two start blocks lead to the same end block.
    const edges: Edge[] = [['B_START', 'B_END'], ['B_OTHER', 'B_END']];
    // With no answer and no clicked start node, the phone waits.
    // assert.equal(isPhoneAwaitingStartNode(edges, [], null), true);
    const { graph } = parseEditorGraph('flowchart TD');
    assert.equal(isPhoneAwaitingStartNode(edges, graph, [], null), true);
});

test('test_history_starts_at_the_clicked_start_node', () => {
    // Two start blocks lead to the same end block.
    const { graph } = parseEditorGraph([
        'flowchart TD',
        '  B_START["Start"]',
        '  B_OTHER["Other"]',
        '  B_END["End"]',
        '  B_START --> B_END',
        '  B_OTHER --> B_END',
    ].join('\n'));
    const edges: Edge[] = [['B_START', 'B_END'], ['B_OTHER', 'B_END']];
    // The clicked start node is the second one, so the first row is that block.
    assert.equal(buildHistoryRows(edges, graph, [], 'B_OTHER')[0].id, 'B_OTHER');
});

test('test_history_rows_follow_the_given_answers', () => {
    // One decision has two answers, and both lead to the end block.
    const { graph } = parseEditorGraph([
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_YES["Yes"]',
        '  Q_CHOICE_NO["No"]',
        '  B_END["End"]',
        '  B_START --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_YES',
        '  Q_ASK --> Q_CHOICE_NO',
        '  Q_CHOICE_YES --> B_END',
        '  Q_CHOICE_NO --> B_END',
    ].join('\n'));
    const edges: Edge[] = [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_ASK', 'Q_CHOICE_NO'], ['Q_CHOICE_YES', 'B_END'], ['Q_CHOICE_NO', 'B_END']];
    // The answer is "No", so the decision row is past and the walk reaches the end block.
    assert.deepEqual(buildHistoryRows(edges, graph, ['Q_CHOICE_NO'], null), [
        { status: 'block', id: 'B_START' },
        { status: 'past', id: 'Q_ASK', chosenChoiceId: 'Q_CHOICE_NO', declinedChoiceIds: ['Q_CHOICE_YES'], revertIndex: 0 },
        { status: 'block', id: 'B_END' },
    ]);
});

test('test_phone_does_not_show_history_with_a_focused_decision', () => {
    // A decision has the focus and uses its context.
    const view: PhoneViewState = { functionsOnly: false, phoneFocusUsesDecisionContext: true, phoneFocusNodeId: 'Q_ASK', phonePreviewChoiceId: null };
    // The phone shows that decision, not the history.
    assert.equal(isPhoneShowingHistory(view), false);
});
