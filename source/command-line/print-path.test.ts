import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executePrintPathCli } from './print-path-test-helpers.ts';

function assertPrintsPathWithNoOtherOptions() {
    // Path 0x00 takes Yes, so the printed source holds the Yes choice and not the No choice.
    const result = executePrintPathCli(['--path', '0x00']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Q_CHOICE_ASK_YES/);
    assert.doesNotMatch(result.stdout, /Q_CHOICE_ASK_NO/);
}
test('test_print_path_prints_the_blocks_of_the_chosen_path', assertPrintsPathWithNoOtherOptions);
