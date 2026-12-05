import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listPrintedLevelIds } from './print-path-test-helpers.ts';

function assertFromLevelStartsAtNearestBlockWithThatLevel() {
    assert.deepEqual(listPrintedLevelIds(['--to', 'B_TARGET', '--fromLevel', '3']), ['B_LOW', 'B_MID', 'B_PLAIN', 'B_TARGET']);
}
test('test_print_path_from_level_starts_at_the_nearest_block_with_that_level', assertFromLevelStartsAtNearestBlockWithThatLevel);

function assertFromLevelAcceptsLargerLevelNumber() {
    assert.deepEqual(listPrintedLevelIds(['--to', 'B_TARGET', '--fromLevel', '2']), ['B_LOW', 'B_MID', 'B_PLAIN', 'B_TARGET']);
}
test('test_print_path_from_level_accepts_a_larger_level_number', assertFromLevelAcceptsLargerLevelNumber);

function assertFromLevelPassesBlockWithNoLevel() {
    assert.deepEqual(listPrintedLevelIds(['--to', 'B_TARGET', '--fromLevel', '1']), ['B_LOW', 'B_PLAIN', 'B_TARGET']);
}
test('test_print_path_from_level_passes_a_block_with_no_level', assertFromLevelPassesBlockWithNoLevel);

function assertFromLevelDoesNotStopAtTargetBlock() {
    assert.deepEqual(listPrintedLevelIds(['--to', 'B_TARGET', '--fromLevel', '4']), ['B_LOW', 'B_MID', 'B_PLAIN', 'B_TARGET', 'B_TOP']);
}
test('test_print_path_from_level_does_not_stop_at_the_target_block', assertFromLevelDoesNotStopAtTargetBlock);

function assertFromLevelWithIncludeAfterAddsEverythingAfterTarget() {
    // The loop shows B_TOP again, although the cut part starts after it.
    assert.deepEqual(listPrintedLevelIds(['--to', 'B_TARGET', '--fromLevel', '3', '--includeAfter']), ['B_AFTER', 'B_LOW', 'B_MID', 'B_PLAIN', 'B_TARGET', 'B_TOP']);
}
test('test_print_path_from_level_with_include_after_adds_everything_after_the_target', assertFromLevelWithIncludeAfterAddsEverythingAfterTarget);
