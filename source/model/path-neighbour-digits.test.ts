import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findNeighbourDigits } from './path-neighbour-digits.ts';
import { listDigitMaximums, computeDigitPath } from './path-diagram.ts';
import type { PathDiagram } from './path-diagram.ts';
import { getNestedDiagram, getReversedDiagram } from './filtered-route-view-model-test-diagrams.ts';

function test_assert_next_digits_count_up_and_skip_numbers_that_draw_the_same_path() {
    assert.deepEqual(findNeighbourDigits(getNestedDiagram(), [0, 0, 0], 1), [0, 1, 0]);
}

function test_assert_next_digits_are_null_on_the_last_path() {
    assert.equal(findNeighbourDigits(getNestedDiagram(), [0, 1, 1], 1), null);
}

function test_assert_previous_digits_go_back_one_path() {
    assert.deepEqual(findNeighbourDigits(getNestedDiagram(), [0, 1, 0], -1), [0, 0, 0]);
}

function test_assert_previous_digits_are_null_on_the_first_path() {
    assert.equal(findNeighbourDigits(getNestedDiagram(), [0, 0, 0], -1), null);
}

// Every number of the diagram, walked, with unreached digits as 0, each once, smallest first.
function listAllDrawnNumbers(diagram: PathDiagram) {
    let numbers: number[][] = [[]];
    for (const maximum of listDigitMaximums(diagram)) {
        const longer: number[][] = [];
        for (const number of numbers) {
            for (let digit = 0; digit <= maximum; digit++)
                longer.push([...number, digit]);
        }
        numbers = longer;
    }
    const drawnNumbers: string[] = [];
    for (const number of numbers)
        drawnNumbers.push(computeDigitPath(diagram, number).digits.join(','));
    return [...new Set(drawnNumbers)].sort();
}

function test_assert_next_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order() {
    const diagram = getReversedDiagram();
    const reached: string[] = [];
    let digits: number[] | null = [0, 0, 0];
    while (digits) {
        reached.push(digits.join(','));
        digits = findNeighbourDigits(diagram, digits, 1);
    }
    assert.deepEqual(reached, listAllDrawnNumbers(diagram));
}

function test_assert_previous_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order() {
    const diagram = getReversedDiagram();
    const expected = listAllDrawnNumbers(diagram).reverse();
    const reached: string[] = [];
    const firstDigits: number[] = [];
    for (const digitText of expected[0].split(','))
        firstDigits.push(Number(digitText));
    let digits: number[] | null = firstDigits;
    while (digits) {
        reached.push(digits.join(','));
        digits = findNeighbourDigits(diagram, digits, -1);
    }
    assert.deepEqual(reached, expected);
}

test('test_next_digits_count_up_and_skip_numbers_that_draw_the_same_path', test_assert_next_digits_count_up_and_skip_numbers_that_draw_the_same_path);
test('test_next_digits_are_null_on_the_last_path', test_assert_next_digits_are_null_on_the_last_path);
test('test_previous_digits_go_back_one_path', test_assert_previous_digits_go_back_one_path);
test('test_previous_digits_are_null_on_the_first_path', test_assert_previous_digits_are_null_on_the_first_path);
test('test_next_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order', test_assert_next_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order);
test('test_previous_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order', test_assert_previous_digits_reach_every_path_once_when_the_file_order_differs_from_the_walk_order);
