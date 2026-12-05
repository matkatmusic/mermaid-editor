import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
import { findAnswersFromRoot, findRouteIdsToNode } from './phone-route-search.ts';
import type { Edge } from './editor-types.ts';

function getDiagramLines(): string[] {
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
    ];
}

function getEdges(): Edge[] {
    return [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_ASK', 'Q_CHOICE_NO'], ['Q_CHOICE_YES', 'B_END'], ['Q_CHOICE_NO', 'B_END']];
}

function assertRouteToAChoiceEndsWithThatChoice(): void {
    const { graph } = parseEditorGraph(getDiagramLines().join('\n'));
    // The route to the "No" choice passes the start block and the decision.
    assert.deepEqual(findRouteIdsToNode('Q_CHOICE_NO', getEdges(), graph), ['B_START', 'Q_ASK', 'Q_CHOICE_NO']);
}

function assertAnswersFromRootToTheFirstDecisionAreEmpty(): void {
    const { graph } = parseEditorGraph(getDiagramLines().join('\n'));
    // The answers needed to reach the decision itself are none.
    assert.deepEqual(findAnswersFromRoot('B_START', 'Q_ASK', getEdges(), graph), []);
}

test('test_route_to_a_choice_ends_with_that_choice', assertRouteToAChoiceEndsWithThatChoice);

test('test_answers_from_root_to_the_first_decision_are_empty', assertAnswersFromRootToTheFirstDecisionAreEmpty);
