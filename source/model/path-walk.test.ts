import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRoots } from './path-walk.ts';

function assert_findRootsListsEachStartBlockOnceInArrowOrder(): void {
    assert.deepEqual(findRoots([['T', 'B'], ['S', 'A'], ['S', 'B']]), ['T', 'S']);
}

test('test_find_roots_lists_each_start_block_once_in_arrow_order', assert_findRootsListsEachStartBlockOnceInArrowOrder);
