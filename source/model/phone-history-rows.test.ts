import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { buildHistoryRows } from './phone-history-rows.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

function assertHistoryStartsAtTheClickedStartNode() {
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
}
test('test_history_starts_at_the_clicked_start_node', assertHistoryStartsAtTheClickedStartNode);

function getDecisionGraphText() {
    return [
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
    ].join('\n');
}

function createDecisionGraph() {
    // One decision has two answers, and both lead to the end block.
    const { graph } = parseEditorGraph(getDecisionGraphText());
    const edges: Edge[] = [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_ASK', 'Q_CHOICE_NO'], ['Q_CHOICE_YES', 'B_END'], ['Q_CHOICE_NO', 'B_END']];
    return { graph, edges };
}

function assertHistoryRowsFollowTheGivenAnswers() {
    const { graph, edges } = createDecisionGraph();
    // The answer is "No", so the decision row is past and the walk reaches the end block.
    assert.deepEqual(buildHistoryRows(edges, graph, ['Q_CHOICE_NO'], null), [
        { status: 'block', id: 'B_START' },
        { status: 'past', id: 'Q_ASK', chosenChoiceId: 'Q_CHOICE_NO', declinedChoiceIds: ['Q_CHOICE_YES'], revertIndex: 0 },
        { status: 'block', id: 'B_END' },
    ]);
}
test('test_history_rows_follow_the_given_answers', assertHistoryRowsFollowTheGivenAnswers);
