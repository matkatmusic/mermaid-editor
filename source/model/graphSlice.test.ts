import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getContextualDecisionSliceIds, findParentNodeId, findSiblingIds, getSliceIds } from './graphSlice.ts';
import type { Edge } from './editor-types.ts';
import type { PhoneViewState } from './phoneRender.ts';

function getIdleView(): PhoneViewState {
    return { functionsOnly: false, phoneFocusUsesDecisionContext: false, phoneFocusNodeId: null, phonePreviewChoiceId: null };
}

function assertParentIsTheBlockBeforeTheArrow(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C']];
    assert.equal(findParentNodeId('C', edges), 'B');
}
test('test_parent_is_the_block_before_the_arrow', assertParentIsTheBlockBeforeTheArrow);

function assertDecisionSliceWalksBackToThePreviousDecisionAndAddsChoices(): void {
    const edges: Edge[] = [['Q_ONE', 'M'], ['M', 'Q_TWO'], ['Q_TWO', 'C1'], ['Q_TWO', 'C2']];
    assert.deepEqual(getContextualDecisionSliceIds('Q_TWO', edges), ['Q_ONE', 'M', 'Q_TWO', 'C1', 'C2']);
}
test('test_decision_slice_walks_back_to_the_previous_decision_and_adds_choices', assertDecisionSliceWalksBackToThePreviousDecisionAndAddsChoices);

function assertDecisionSliceStopsOnALoop(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'A']];
    assert.deepEqual(getContextualDecisionSliceIds('B', edges), ['A', 'B']);
}
test('test_decision_slice_stops_on_a_loop', assertDecisionSliceStopsOnALoop);

function assertSliceStartsAtTheRootAndStopsAtAFork(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C'], ['C', 'D'], ['C', 'E']];
    assert.deepEqual(getSliceIds(edges, getIdleView(), []), ['A', 'B', 'C', 'D', 'E']);
}
test('test_slice_starts_at_the_root_and_stops_at_a_fork', assertSliceStartsAtTheRootAndStopsAtAFork);

function assertSliceStartsAtTheParentOfTheLastAnswer(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C'], ['C', 'D']];
    assert.deepEqual(getSliceIds(edges, getIdleView(), ['B']), ['A', 'B', 'C', 'D']);
}
test('test_slice_starts_at_the_parent_of_the_last_answer', assertSliceStartsAtTheParentOfTheLastAnswer);

function assertSliceStartsAtTheFocusedBlock(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C']];
    const view = { ...getIdleView(), phoneFocusNodeId: 'B' };
    assert.deepEqual(getSliceIds(edges, view, []), ['B', 'C']);
}
test('test_slice_starts_at_the_focused_block', assertSliceStartsAtTheFocusedBlock);

function assertSliceStopsOnALoop(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C'], ['C', 'B']];
    assert.deepEqual(getSliceIds(edges, getIdleView(), []), ['A', 'B', 'C']);
}
test('test_slice_stops_on_a_loop', assertSliceStopsOnALoop);

function assertSiblingsAreEmptyWithoutDecisionContext(): void {
    const edges: Edge[] = [['A', 'B'], ['A', 'C']];
    assert.deepEqual(findSiblingIds(['A', 'B'], edges, getIdleView(), []), []);
}
test('test_siblings_are_empty_without_decision_context', assertSiblingsAreEmptyWithoutDecisionContext);

function assertSiblingsAreOtherChoicesOfTheFirstBlock(): void {
    const edges: Edge[] = [['A', 'B'], ['A', 'C'], ['A', 'D']];
    assert.deepEqual(findSiblingIds(['A', 'B'], edges, getIdleView(), ['B']), ['C', 'D']);
}
test('test_siblings_are_other_choices_of_the_first_block', assertSiblingsAreOtherChoicesOfTheFirstBlock);
