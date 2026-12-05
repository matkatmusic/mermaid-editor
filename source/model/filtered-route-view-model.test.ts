import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isViewRoutePresent,isViewLimitingEdits, findUndoDecisionId } from './filtered-route-view-model.ts';
import type { FilteredRouteView } from './filtered-route-view-model.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';

function getRuleGraphNodeLines() {
    return [
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_YES["Yes block"]',
        '  B_NO["No block"]',
        '  B_END["End"]',
    ];
}

function getRuleGraphEdgeLines() {
    return [
        '  B_START --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO',
        '  Q_CHOICE_ASK_YES --> B_YES',
        '  Q_CHOICE_ASK_NO --> B_NO',
        '  B_YES --> B_END',
        '  B_NO --> B_END',
    ];
}

function getRuleGraph() {
    const { graph } = parseEditorGraph([...getRuleGraphNodeLines(), ...getRuleGraphEdgeLines()].join('\n'));
    return graph;
}

function getDownstreamView(clickedIds: string[]): FilteredRouteView {
    return { kind: 'downstream', clickedIds, clickHistory: [], startDigit: 0, decisionDigits: {}, pathIds: null, shownNodeIds: [], protectedIds: [] };
}

function getOnePathView(decisionDigits: Record<string, number>): FilteredRouteView {
    const protectedIds = ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_YES', 'B_YES', 'B_END'];
    return { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits, pathIds: protectedIds, shownNodeIds: protectedIds, protectedIds };
}

function assertNoViewDoesNotLimitEdits() {
    assert.equal(isViewLimitingEdits(null), false);
}
test('test_no_view_does_not_limit_edits', assertNoViewDoesNotLimitEdits);

function assertDownstreamViewWithoutClicksDoesNotLimitEdits() {
    assert.equal(isViewLimitingEdits(getDownstreamView([])), false);
}
test('test_downstream_view_without_clicks_does_not_limit_edits', assertDownstreamViewWithoutClicksDoesNotLimitEdits);

function assertDownstreamViewWithAClickLimitsEdits() {
    assert.equal(isViewLimitingEdits(getDownstreamView(['B_YES'])), true);
}
test('test_downstream_view_with_a_click_limits_edits', assertDownstreamViewWithAClickLimitsEdits);

function assertOnePathViewLimitsEdits() {
    assert.equal(isViewLimitingEdits(getOnePathView({})), true);
}
test('test_one_path_view_limits_edits', assertOnePathViewLimitsEdits);

function assertOnePathViewHasARoute() {
    assert.equal(isViewRoutePresent(getOnePathView({}), getRuleGraph()), true);
}
test('test_one_path_view_has_a_route', assertOnePathViewHasARoute);

function assertClicksInRouteOrderHaveARoute() {
    assert.equal(isViewRoutePresent(getDownstreamView(['Q_ASK', 'B_YES']), getRuleGraph()), true);
}
test('test_clicks_in_route_order_have_a_route', assertClicksInRouteOrderHaveARoute);

function assertClicksOnTwoBranchesHaveNoRoute() {
    assert.equal(isViewRoutePresent(getDownstreamView(['B_YES', 'B_NO']), getRuleGraph()), false);
}
test('test_clicks_on_two_branches_have_no_route', assertClicksOnTwoBranchesHaveNoRoute);

function assertUndoDecisionIsTheDecisionOffItsFirstChoice() {
    assert.equal(findUndoDecisionId(getOnePathView({ Q_ASK: 1 }), getRuleGraph()), 'Q_ASK');
}
test('test_undo_decision_is_the_decision_off_its_first_choice', assertUndoDecisionIsTheDecisionOffItsFirstChoice);

function assertNoUndoDecisionWhenEveryDecisionTakesItsFirstChoice() {
    assert.equal(findUndoDecisionId(getOnePathView({ Q_ASK: 0 }), getRuleGraph()), undefined);
}
test('test_no_undo_decision_when_every_decision_takes_its_first_choice', assertNoUndoDecisionWhenEveryDecisionTakesItsFirstChoice);
