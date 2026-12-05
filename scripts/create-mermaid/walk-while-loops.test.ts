import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { appendDoStatementToOutcome,appendWhileStatementToOutcome } from "./walk-while-loops.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function test_assertWhileExitsThroughNoChoiceWithOppositeCondition(): void {
    const [statement] = parseStatements("while (index < total) { step(); }");
    const outcome = createWalkOutcome("B_f");
    appendWhileStatementToOutcome(statement as ts.WhileStatement, outcome, createWalkContext());
    let hasOppositeConditionLabel = false;
    for (const line of outcome.boxLines) {
        const isOppositeConditionLine = line.endsWith('["index >= total"]');
        if (isOppositeConditionLine) {
            hasOppositeConditionLabel = true;
        }
    }
    assert.equal(hasOppositeConditionLabel, true);
    assert.equal(outcome.openPaths.length, 1);
    assert.equal(outcome.openPaths[0][1].endsWith("_N"), true);
}

function test_assertWhileLoopsBodyBackToDiamond(): void {
    const [statement] = parseStatements("while (more) { step(); }");
    const outcome = createWalkOutcome("B_f");
    appendWhileStatementToOutcome(statement as ts.WhileStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, [
        "B_f --> Q_while_more",
        "Q_while_more --> Q_CHOICE_while_more_Y --> B_step --> Q_while_more",
    ]);
}

function test_assertDoLinksTrueChoiceBackToFirstBodyBox(): void {
    const [statement] = parseStatements("do { step(); } while (more);");
    const outcome = createWalkOutcome("B_f");
    appendDoStatementToOutcome(statement as ts.DoStatement, outcome, createWalkContext());
    const lastEdgeLine = outcome.edgeLines[outcome.edgeLines.length - 1];
    assert.equal(lastEdgeLine.endsWith("_Y --> B_step"), true);
    assert.equal(outcome.firstBoxId, "B_step");
}

test("test_walkWhileStatement_exitsThroughNoChoiceWithOppositeCondition", test_assertWhileExitsThroughNoChoiceWithOppositeCondition);
test("test_walkWhileStatement_loopsBodyBackToDiamond", test_assertWhileLoopsBodyBackToDiamond);
test("test_appendDoStatementToOutcome_linksTrueChoiceBackToFirstBodyBox", test_assertDoLinksTrueChoiceBackToFirstBodyBox);
