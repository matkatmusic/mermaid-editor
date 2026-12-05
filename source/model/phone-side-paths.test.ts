import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findMainParentId, findMainPathParentId, listParentIds, listShownIds, listSideParentIds, listSidePath } from './phone-side-paths.ts';
import type { Edge } from './editor-types.ts';
import type { Row } from './phone-history-rows.ts';

// Graph: A -> C, B -> C, A -> M, M -> C, X -> B
function getEdges(): Edge[] {
    return [['A', 'C'], ['B', 'C'], ['A', 'M'], ['M', 'C'], ['X', 'B']];
}

function getPastRow(): Row {
    return { id: 'Q1', status: 'past', chosenChoiceId: 'Y', declinedChoiceIds: ['N'] } as unknown as Row;
}

function assertListParentIdsReturnsEveryParentInEdgeOrder() {
    // Scenario: every node with an arrow into C is listed in edge order.
    const parentIds = listParentIds('C', getEdges());
    assert.deepEqual(parentIds, ['A', 'B', 'M']);
}

function assertFindMainParentIdReturnsUndefinedWithoutPreviousRow() {
    // Scenario: with no previous row there is no main parent.
    assert.equal(findMainParentId(undefined, 'C'), undefined);
}

function assertFindMainPathParentIdPrefersTheMainParentItself() {
    // Scenario: when mainParentId is a direct parent, it is the main path parent.
    assert.equal(findMainPathParentId('C', 'B', getEdges()), 'B');
}

function assertFindMainPathParentIdFindsAParentBelowTheMainParent() {
    // Scenario: X is not a parent of C, but X is above B, so B is the main path parent.
    assert.equal(findMainPathParentId('C', 'X', getEdges()), 'B');
}

function assertFindMainPathParentIdReturnsUndefinedWhenNoParentReachesTheMainParent() {
    // Scenario: nothing reaches the unknown node Z, so there is no main path parent.
    assert.equal(findMainPathParentId('C', 'Z', getEdges()), undefined);
}

function assertListSideParentIdsKeepsOnlyParentsApartFromTheMainPath() {
    // Scenario: with main path through A, B shares no ancestor with A, but M comes from A.
    const sideParentIds = listSideParentIds('C', 'A', getEdges());
    assert.deepEqual(sideParentIds, ['B']);
}

function assertListSideParentIdsComparesParentsWithEachOtherWithoutAMainPath() {
    // Scenario: with no main path, A and M share A, so only B stays.
    const sideParentIds = listSideParentIds('C', undefined, getEdges());
    assert.deepEqual(sideParentIds, ['B']);
}

function assertListSidePathWalksUpToTheFirstUnseenParentTopFirst() {
    // Scenario: from B the walk goes up to X, and lists X before B.
    const sidePath = listSidePath('B', getEdges(), new Set(['C']));
    assert.deepEqual(sidePath, ['X', 'B']);
}

function assertListSidePathStopsAtANodeAlreadyOnScreen() {
    // Scenario: X is already shown, so the side path holds only B.
    const sidePath = listSidePath('B', getEdges(), new Set(['X']));
    assert.deepEqual(sidePath, ['B']);
}

function assertListShownIdsAddsChoicesOfPastRowsOnly() {
    // Scenario: a past row shows its chosen and declined choices, the current row shows only itself.
    const currentRow = { id: 'Q2', status: 'current' } as unknown as Row;
    const shownIds = listShownIds([getPastRow(), currentRow]);
    assert.deepEqual([...shownIds].sort(), ['N', 'Q1', 'Q2', 'Y']);
}

function assertFindMainParentIdReturnsTheChosenChoiceOfAPastRow() {
    // Scenario: after a past row, the walk came from the chosen choice.
    assert.equal(findMainParentId(getPastRow(), 'Z'), 'Y');
}

function assertFindMainParentIdReturnsThePastRowWhenTheNodeIsTheChosenChoice() {
    // Scenario: when the node is the chosen choice, the walk came from the past row.
    assert.equal(findMainParentId(getPastRow(), 'Y'), 'Q1');
}

test('test_listParentIds_returns_every_parent_in_edge_order', assertListParentIdsReturnsEveryParentInEdgeOrder);
test('test_findMainParentId_returns_undefined_without_previous_row', assertFindMainParentIdReturnsUndefinedWithoutPreviousRow);
test('test_findMainPathParentId_prefers_the_main_parent_itself', assertFindMainPathParentIdPrefersTheMainParentItself);
test('test_findMainPathParentId_finds_a_parent_below_the_main_parent', assertFindMainPathParentIdFindsAParentBelowTheMainParent);
test('test_findMainPathParentId_returns_undefined_when_no_parent_reaches_the_main_parent', assertFindMainPathParentIdReturnsUndefinedWhenNoParentReachesTheMainParent);
test('test_listSideParentIds_keeps_only_parents_apart_from_the_main_path', assertListSideParentIdsKeepsOnlyParentsApartFromTheMainPath);
test('test_listSideParentIds_compares_parents_with_each_other_without_a_main_path', assertListSideParentIdsComparesParentsWithEachOtherWithoutAMainPath);
test('test_listSidePath_walks_up_to_the_first_unseen_parent_top_first', assertListSidePathWalksUpToTheFirstUnseenParentTopFirst);
test('test_listSidePath_stops_at_a_node_already_on_screen', assertListSidePathStopsAtANodeAlreadyOnScreen);
test('test_listShownIds_adds_choices_of_past_rows_only', assertListShownIdsAddsChoicesOfPastRowsOnly);
test('test_findMainParentId_returns_the_chosen_choice_of_a_past_row', assertFindMainParentIdReturnsTheChosenChoiceOfAPastRow);
test('test_findMainParentId_returns_the_past_row_when_the_node_is_the_chosen_choice', assertFindMainParentIdReturnsThePastRowWhenTheNodeIsTheChosenChoice);
