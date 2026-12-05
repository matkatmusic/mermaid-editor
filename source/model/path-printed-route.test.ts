import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPrintedRoute, findRouteDigits } from './path-printed-route.ts';
import type { PathDiagram } from './path-diagram.ts';
import { getLoopDiagram, getNestedDiagram } from './filtered-route-view-model-test-diagrams.ts';

function assertPrintedRouteEndsAtChoiceOfLastDecision() {
    assert.deepEqual(findPrintedRoute(getNestedDiagram(), [0, 1, 1], undefined), ['S', 'Q1', 'Q2', 'C']);
}

function assertPrintedRouteSkipsLastDecisionWithNoChoice() {
    // The walk comes back to Q, finds no unused arrow, and ends there.
    const diagram: PathDiagram = { startIds: ['S'], decisionIds: ['Q'], edges: [['S', 'Q'], ['Q', 'A'], ['A', 'Q']] };
    assert.deepEqual(findPrintedRoute(diagram, [0, 0], undefined), ['S', 'Q', 'A']);
}

function assertPrintedRouteWithNoDecisionIsWholePath() {
    const diagram: PathDiagram = { startIds: ['S'], decisionIds: [], edges: [['S', 'A'], ['A', 'B']] };
    assert.deepEqual(findPrintedRoute(diagram, [0], undefined), ['S', 'A', 'B']);
}

function assertPrintedRouteToBlockEndsAtFirstPlaceOnPath() {
    assert.deepEqual(findPrintedRoute(getLoopDiagram(), [0, 1], 'A'), ['S', 'Q', 'B', 'Q', 'A']);
}

function findPrintedRouteToBlockOffPath() {
    return findPrintedRoute(getLoopDiagram(), [0, 2], 'A');
}

function assertPrintedRouteToBlockOffPathThrows() {
    assert.throws(findPrintedRouteToBlockOffPath, /Block A is not on path 0x02/);
}

function assertRouteDigitsNameChoiceEachDecisionTakes() {
    assert.deepEqual(findRouteDigits(getNestedDiagram(), ['S', 'Q1', 'Q2', 'C']), [0, 1, 1]);
}

function assertRouteDigitsOfRouteThroughLoopDrawThatRoute() {
    assert.deepEqual(findRouteDigits(getLoopDiagram(), ['S', 'Q', 'B', 'Q', 'A']), [0, 1]);
}

function assertRouteDigitsAreNullWhenNoPathNumberDrawsRoute() {
    // After A the walk must take the first unused choice, B; the route takes X.
    assert.equal(findRouteDigits(getLoopDiagram(), ['S', 'Q', 'A', 'Q', 'X']), null);
}

test('test_printed_route_ends_at_the_choice_of_the_last_decision', assertPrintedRouteEndsAtChoiceOfLastDecision);
test('test_printed_route_skips_a_last_decision_that_takes_no_choice', assertPrintedRouteSkipsLastDecisionWithNoChoice);
test('test_printed_route_of_a_path_with_no_decision_is_the_whole_path', assertPrintedRouteWithNoDecisionIsWholePath);
test('test_printed_route_to_a_block_ends_at_its_first_place_on_the_path', assertPrintedRouteToBlockEndsAtFirstPlaceOnPath);
test('test_printed_route_to_a_block_off_the_path_throws', assertPrintedRouteToBlockOffPathThrows);
test('test_route_digits_name_the_choice_each_decision_takes', assertRouteDigitsNameChoiceEachDecisionTakes);
test('test_route_digits_of_a_route_through_a_loop_draw_that_route', assertRouteDigitsOfRouteThroughLoopDrawThatRoute);
test('test_route_digits_are_null_when_no_path_number_draws_the_route', assertRouteDigitsAreNullWhenNoPathNumberDrawsRoute);
