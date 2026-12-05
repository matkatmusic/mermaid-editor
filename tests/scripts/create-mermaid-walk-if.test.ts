// Behavioral checks for scripts/create-mermaid/walk-if.ts. Run alone: bun test ./tests/scripts/create-mermaid-walk-if.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { addIfStatementToOutcome } from "../../scripts/create-mermaid/walk-if.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "./create-mermaid-test-helpers.ts";

function createOutcomeOfWalkingIfWithoutElse() {
    const [statement] = parseStatements("if (ready) { go(); }");
    const outcome = createWalkOutcome("B_f");
    addIfStatementToOutcome(statement as ts.IfStatement, outcome, createWalkContext());
    return outcome;
}

function assertWalkIfStatementAddsDiamondAndChoicesAndLeavesOneOpenPathPerArm(): void {
    // Scenario: an if with no else leaves the then arm and the empty else arm open.
    const outcome = createOutcomeOfWalkingIfWithoutElse();
    assert.deepEqual(outcome.boxLines, [
        'Q_ready{"if( ready )"}',
        'Q_CHOICE_ready_Y["TRUE"]',
        'Q_CHOICE_ready_N["FALSE"]',
        'B_go["go()"]',
    ]);
    assert.deepEqual(outcome.edgeLines, ["B_f --> Q_ready"]);
    assert.deepEqual(outcome.openPaths, [
        ["Q_ready", "Q_CHOICE_ready_Y", "B_go"],
        ["Q_ready", "Q_CHOICE_ready_N"],
    ]);
    assert.equal(outcome.firstBoxId, "Q_ready");
}

test("test_walkIfStatement_addsDiamondAndChoicesAndLeavesOneOpenPathPerArm", assertWalkIfStatementAddsDiamondAndChoicesAndLeavesOneOpenPathPerArm);
