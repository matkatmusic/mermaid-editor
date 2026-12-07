import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getLoopDiagram, getNestedDiagram, getReversedDiagram } from './filteredRouteViewModelTestDiagrams.ts';

function assertLoopDiagramHasOneStartAndOneDecision() {
    const diagram = getLoopDiagram();
    assert.deepEqual(diagram.startIds, ['S']);
    assert.deepEqual(diagram.decisionIds, ['Q']);
}

function assertNestedDiagramHasTwoDecisions() {
    assert.deepEqual(getNestedDiagram().decisionIds, ['Q1', 'Q2']);
}

function assertReversedDiagramHasTwoStarts() {
    assert.deepEqual(getReversedDiagram().startIds, ['S', 'T']);
}

test('test_loop_diagram_has_one_start_and_one_decision', assertLoopDiagramHasOneStartAndOneDecision);

test('test_nested_diagram_has_two_decisions', assertNestedDiagramHasTwoDecisions);

test('test_reversed_diagram_has_two_starts', assertReversedDiagramHasTwoStarts);
