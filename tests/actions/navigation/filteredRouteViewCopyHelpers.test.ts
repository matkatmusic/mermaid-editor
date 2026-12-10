import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getLoopSource, listPrintedIds } from './filteredRouteViewCopyHelpers.ts';

function assertListPrintedIdsListsSortedBlockIds() {
    // Action: run a command that prints the loop diagram.
    const printedIds = listPrintedIds(`printf '%s' '${getLoopSource()}'`);
    // Check: every block and decision id of the diagram is listed, sorted.
    assert.deepEqual(printedIds, ['B_A', 'B_B', 'B_END', 'B_START', 'Q_CHOICE_LOOP_A', 'Q_CHOICE_LOOP_B', 'Q_CHOICE_LOOP_EXIT', 'Q_LOOP']);
}

test('test_list_printed_ids_lists_the_block_ids_the_command_prints_in_order', assertListPrintedIdsListsSortedBlockIds);
