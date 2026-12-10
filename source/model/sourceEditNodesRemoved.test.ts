import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithNodesRemoved } from "./sourceEditNodesRemoved.ts";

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

function assertRemovingTwoNodesPassesAStepThatPointsADecisionAtABlock(): void {
    // Scenario: removing Q_B first points Q_A straight at B_END; removing B_END then takes that arrow away.
    const source = 'flowchart TD\n  Q_A{"A?"}\n  Q_B{"B?"}\n  Q_CHOICE_B_Y["yes"]\n  B_END["End"]\n  Q_A --> Q_B\n  Q_B --> Q_CHOICE_B_Y\n  Q_CHOICE_B_Y --> B_END';
    assert.equal(buildSourceWithNodesRemoved(source, ["Q_B", "B_END"]), 'flowchart TD\n  Q_A{"A?"}');
}

test("test_removing_two_nodes_passes_a_step_that_points_a_decision_at_a_block", assertRemovingTwoNodesPassesAStepThatPointsADecisionAtABlock);
test("test_removing_a_question_removes_its_choice_and_keeps_the_next_question",assertRemovingAQuestionRemovesItsChoiceAndKeepsTheNextQuestion);
test("test_removing_blocks_keeps_the_other_blocks", assertRemovingBlocksKeepsTheOtherBlocks);
test("test_removing_an_unknown_id_returns_the_source_unchanged", assertRemovingAnUnknownIdReturnsTheSourceUnchanged);
test("test_removing_from_a_source_with_problems_throws", assertRemovingFromSourceWithProblemsThrows);
