import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { addIfStatementToOutcome } from "./walkIf.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function test_addIfStatementToOutcome_addsDiamondAndChoiceBoxesAndFirstBoxId(): void {
    // Scenario: an if with no else adds the diamond, TRUE box, FALSE box, and the then call box.
    const [statement] = parseStatements("if (ready) { go(); }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.boxLines, [
        'Q_ready{"if( ready )"}',
        'Q_CHOICE_ready_Y["TRUE"]',
        'Q_CHOICE_ready_N["FALSE"]',
        'B_go["go()"]',
    ]);
    assert.equal(outcome.firstBoxId, "Q_ready");
}
test("test_addIfStatementToOutcome_addsDiamondAndChoiceBoxesAndFirstBoxId", test_addIfStatementToOutcome_addsDiamondAndChoiceBoxesAndFirstBoxId);

function test_addIfStatementToOutcome_connectsIncomingPathToDiamond(): void {
    // Scenario: the open path before the if gets an edge into the diamond.
    const [statement] = parseStatements("if (ready) { go(); }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, ["B_f --> Q_ready"]);
}
test("test_addIfStatementToOutcome_connectsIncomingPathToDiamond", test_addIfStatementToOutcome_connectsIncomingPathToDiamond);

function test_addIfStatementToOutcome_leavesOneOpenPathPerArm(): void {
    // Scenario: the then arm and the empty else arm each leave one open path.
    const [statement] = parseStatements("if (ready) { go(); }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.openPaths, [
        ["Q_ready", "Q_CHOICE_ready_Y", "B_go"],
        ["Q_ready", "Q_CHOICE_ready_N"],
    ]);
}
test("test_addIfStatementToOutcome_leavesOneOpenPathPerArm", test_addIfStatementToOutcome_leavesOneOpenPathPerArm);

function test_addIfStatementToOutcome_walksElseBranchStatements(): void {
    // Scenario: an else arm adds its own call box and open path.
    const [statement] = parseStatements("if (ready) { go(); } else { stop(); }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    assert.ok(outcome.boxLines.includes('B_stop["stop()"]'));
    assert.deepEqual(outcome.openPaths[1], ["Q_ready", "Q_CHOICE_ready_N", "B_stop"]);
}
test("test_addIfStatementToOutcome_walksElseBranchStatements", test_addIfStatementToOutcome_walksElseBranchStatements);

function test_addIfStatementToOutcome_collectsExitIdsFromBothArms(): void {
    // Scenario: a return in each arm adds one exit id per arm.
    const [statement] = parseStatements("if (ready) { return a; } else { return b; }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    assert.equal(outcome.exitIds.length, 2);
}
test("test_addIfStatementToOutcome_collectsExitIdsFromBothArms", test_addIfStatementToOutcome_collectsExitIdsFromBothArms);
