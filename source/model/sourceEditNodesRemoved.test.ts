import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithNodesRemoved } from "./source-edit-nodes-removed.ts";

function assertRemovingAQuestionRemovesItsChoiceAndKeepsTheNextQuestion(): void {
    // Scenario: Q_ONE leads to a choice that leads to Q_TWO; removing Q_ONE removes the choice too.
    const source = 'flowchart TD\n  Q_ONE{"one"}\n  Q_CHOICE1["yes"]\n  Q_TWO{"two"}\n  Q_ONE --> Q_CHOICE1\n  Q_CHOICE1 --> Q_TWO';
    assert.equal(buildSourceWithNodesRemoved(source, ["Q_ONE"]), 'flowchart TD\n  Q_TWO{"two"}');
}

function assertRemovingBlocksKeepsTheOtherBlocks(): void {
    // Scenario: two of three lone blocks are named; only the third block stays.
    const source = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]';
    assert.equal(buildSourceWithNodesRemoved(source, ["B_A", "B_B"]), 'flowchart TD\n  B_C["C"]');
}

function assertRemovingAnUnknownIdReturnsTheSourceUnchanged(): void {
    // Scenario: the id names no node, so the source text comes back unchanged.
    assert.equal(buildSourceWithNodesRemoved('flowchart TD\n  B_A["A"]', ["B_X"]), 'flowchart TD\n  B_A["A"]');
}

function executeRemovalFromSourceWithProblems(): void {
    buildSourceWithNodesRemoved('flowchart TD\n  X1["A"]', ["X1"]);
}

function assertRemovingFromSourceWithProblemsThrows(): void {
    // Scenario: the source has a node id with a wrong prefix, so the parse problems are thrown.
    assert.throws(executeRemovalFromSourceWithProblems, /non-compliant prefix/);
}

test("test_removing_a_question_removes_its_choice_and_keeps_the_next_question", assertRemovingAQuestionRemovesItsChoiceAndKeepsTheNextQuestion);
test("test_removing_blocks_keeps_the_other_blocks", assertRemovingBlocksKeepsTheOtherBlocks);
test("test_removing_an_unknown_id_returns_the_source_unchanged", assertRemovingAnUnknownIdReturnsTheSourceUnchanged);
test("test_removing_from_a_source_with_problems_throws", assertRemovingFromSourceWithProblemsThrows);
