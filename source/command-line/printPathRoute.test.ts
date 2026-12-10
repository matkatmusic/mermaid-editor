import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAllIds,listPrintedIds, executePrintPathCli } from './printPathTestHelpers.ts';

function assertPathEndsAtTheChoiceOfTheLastDecision(): void {
    assert.deepEqual(listPrintedIds(['--path', '0x01']), ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO']);
}
test('test_print_path_ends_at_the_choice_of_the_last_decision', assertPathEndsAtTheChoiceOfTheLastDecision);

function assertPathEndsAtTheBlockNamedByTo(): void {
    assert.deepEqual(listPrintedIds(['--path', '0x01', '--to', 'B_NO']), ['B_NO', 'B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO']);
}
test('test_print_path_ends_at_the_block_named_by_to', assertPathEndsAtTheBlockNamedByTo);

function assertIncludeAfterPrintsEveryBlockAfterTheRoute(): void {
    assert.deepEqual(listPrintedIds(['--path', '0x01', '--includeAfter']), ['B_END', 'B_NO', 'B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO']);
}
test('test_print_path_include_after_prints_every_block_after_the_route', assertIncludeAfterPrintsEveryBlockAfterTheRoute);

function assertIncludeAfterADecisionPrintsEveryBranch(): void {
    assert.deepEqual(listPrintedIds(['--path', '0x00', '--to', 'Q_ASK', '--includeAfter']), getAllIds());
}
test('test_print_path_include_after_a_decision_prints_every_branch', assertIncludeAfterADecisionPrintsEveryBranch);

function assertDirectionAndPropsLineAreKept(): void {
    const result = executePrintPathCli(['--path', '0x00']);
    assert.ok(result.stdout.startsWith('flowchart LR\n'), result.stdout + result.stderr);
    assert.ok(result.stdout.includes('"note":"kept note"'), result.stdout);
}
test('test_print_path_keeps_the_direction_and_the_props_line', assertDirectionAndPropsLineAreKept);
