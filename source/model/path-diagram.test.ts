/* eslint-disable check-file/filename-naming-convention -- the filename matches the path-diagram.ts it tests */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPathNumber, listDigitMaximums, parsePathNumber, computeDigitPath } from './path-diagram.ts';
import type { PathDiagram } from './path-diagram.ts';
import type { Edge } from './editor-types.ts';
import { getLoopDiagram, getNestedDiagram, getReversedDiagram } from './filteredRouteViewModelTestDiagrams.ts';

function assertDigitWalkTakesChoiceEachDigitNames() {
    assert.deepEqual(computeDigitPath(getLoopDiagram(), [0, 2]).pathIds, ['S', 'Q', 'X', 'E']);
}
test('test_digit_walk_takes_the_choice_each_digit_names', assertDigitWalkTakesChoiceEachDigitNames);

function assertDigitWalkTakesFirstUnusedChoiceWhenNamedArrowIsUsed() {
    assert.deepEqual(computeDigitPath(getLoopDiagram(), [0, 1]).pathIds, ['S', 'Q', 'B', 'Q', 'A', 'Q', 'X', 'E']);
}
test('test_digit_walk_takes_the_first_unused_choice_when_the_named_arrow_is_used', assertDigitWalkTakesFirstUnusedChoiceWhenNamedArrowIsUsed);

function assertDigitWalkEndsWhenNoArrowIsUnused() {
    const diagram: PathDiagram = { startIds: ['S'], decisionIds: ['Q'], edges: [['S', 'Q'], ['Q', 'A'], ['A', 'Q']] };
    assert.deepEqual(computeDigitPath(diagram, [0, 0]).pathIds, ['S', 'Q', 'A', 'Q']);
}
test('test_digit_walk_ends_when_no_arrow_is_unused', assertDigitWalkEndsWhenNoArrowIsUnused);

function assertDigitWalkShowsUnreachedDigitsAsZero() {
    assert.deepEqual(computeDigitPath(getNestedDiagram(), [0, 0, 1]), { pathIds: ['S', 'Q1', 'A'], digits: [0, 0, 0] });
}
test('test_digit_walk_shows_unreached_digits_as_zero', assertDigitWalkShowsUnreachedDigitsAsZero);

function assertDigitWalkStartsAtStartBlockOfLeftmostDigit() {
    assert.equal(computeDigitPath(getReversedDiagram(), [1, 0, 0]).pathIds[0], 'T');
}
test('test_digit_walk_starts_at_the_start_block_of_the_leftmost_digit', assertDigitWalkStartsAtStartBlockOfLeftmostDigit);

function assertDigitMaximumsHoldStartBlocksThenEachDecision() {
    assert.deepEqual(listDigitMaximums(getReversedDiagram()), [1, 1, 1]);
}
test('test_digit_maximums_hold_the_start_blocks_then_each_decision', assertDigitMaximumsHoldStartBlocksThenEachDecision);

function assertDigitMaximumsRefuseMoreThan16Choices() {
    const edges: Edge[] = [];
    for (let choice = 0; choice < 17; choice++)
        edges.push(['Q', `C${choice}`]);
    function listMaximumsOfTooManyChoices() {
        return listDigitMaximums({ startIds: ['Q'], decisionIds: ['Q'], edges });
    }
    assert.throws(listMaximumsOfTooManyChoices, /16/);
}
test('test_digit_maximums_refuse_more_than_16_choices', assertDigitMaximumsRefuseMoreThan16Choices);

function assertPathNumberTextWritesOneHexDigitForEachDigit() {
    assert.equal(formatPathNumber([0, 1, 10]), '0x01A');
}
test('test_path_number_text_writes_one_hex_digit_for_each_digit', assertPathNumberTextWritesOneHexDigitForEachDigit);

function assertPathNumberTextReadsBackAsDigits() {
    const diagram: PathDiagram = { startIds: ['S'], decisionIds: ['Q1'], edges: [['S', 'Q1'], ['Q1', 'A'], ['Q1', 'B']] };
    assert.deepEqual(parsePathNumber('0x01', diagram), [0, 1]);
}
test('test_path_number_text_reads_back_as_digits', assertPathNumberTextReadsBackAsDigits);
