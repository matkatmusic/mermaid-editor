import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getLoopDiagram, getNestedDiagram, getReversedDiagram } from './filtered-route-view-model-test-diagrams.ts';

test('test_loop_diagram_has_one_start_and_one_decision', () => {
    const diagram = getLoopDiagram();
    assert.deepEqual(diagram.startIds, ['S']);
    assert.deepEqual(diagram.decisionIds, ['Q']);
});

test('test_nested_diagram_has_two_decisions', () => {
    assert.deepEqual(getNestedDiagram().decisionIds, ['Q1', 'Q2']);
});

test('test_reversed_diagram_has_two_starts', () => {
    assert.deepEqual(getReversedDiagram().startIds, ['S', 'T']);
});
