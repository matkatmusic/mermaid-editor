// Behavioral checks for walk-statements.ts. Run alone: bun test ./scripts/create-mermaid/walk-statements.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStatementsOutcome } from "./walk-statements.ts";
import { createWalkContext, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function test_assertWalkStatementsChainsPlainStatementsIntoOneOpenPath(): void {
    const outcome = buildStatementsOutcome([["B_f"]], parseStatements("first();\nsecond();"), createWalkContext());
    assert.deepEqual(outcome.openPaths, [["B_f", "B_first", "B_second"]]);
    assert.equal(outcome.firstBoxId, "B_first");
}

function test_assertWalkStatementsSendsIfThroughDiamondHandler(): void {
    const outcome = buildStatementsOutcome([["B_f"]], parseStatements("if (ready) { go(); }"), createWalkContext());
    assert.equal(outcome.firstBoxId, "Q_ready");
    assert.equal(outcome.openPaths.length, 2);
}

function test_assertWalkStatementsSendsWhileThroughLoopHandler(): void {
    const outcome = buildStatementsOutcome([["B_f"]], parseStatements("while (ready) { go(); }"), createWalkContext());
    assert.equal(outcome.firstBoxId, "Q_while_ready");
}

function test_assertWalkStatementsSendsForOfThroughLoopHandler(): void {
    const withLoop = buildStatementsOutcome([["B_f"]], parseStatements("for (const item of items) { go(); }"), createWalkContext());
    const withPlain = buildStatementsOutcome([["B_f"]], parseStatements("go();"), createWalkContext());
    assert.notDeepEqual(withLoop.boxLines, withPlain.boxLines);
}

function test_assertWalkStatementsSendsForInThroughLoopHandler(): void {
    const withLoop = buildStatementsOutcome([["B_f"]], parseStatements("for (const key in items) { go(); }"), createWalkContext());
    const withPlain = buildStatementsOutcome([["B_f"]], parseStatements("go();"), createWalkContext());
    assert.notDeepEqual(withLoop.boxLines, withPlain.boxLines);
}

function test_assertWalkStatementsSendsForThroughLoopHandler(): void {
    const withLoop = buildStatementsOutcome([["B_f"]], parseStatements("for (let i = 0; i < 3; i++) { go(); }"), createWalkContext());
    const withPlain = buildStatementsOutcome([["B_f"]], parseStatements("go();"), createWalkContext());
    assert.notDeepEqual(withLoop.boxLines, withPlain.boxLines);
}

function test_assertWalkStatementsSendsDoWhileThroughLoopHandler(): void {
    const withLoop = buildStatementsOutcome([["B_f"]], parseStatements("do { go(); } while (ready);"), createWalkContext());
    const withPlain = buildStatementsOutcome([["B_f"]], parseStatements("go();"), createWalkContext());
    assert.notDeepEqual(withLoop.boxLines, withPlain.boxLines);
}

test("test_walkStatements_chainsPlainStatementsIntoOneOpenPath", test_assertWalkStatementsChainsPlainStatementsIntoOneOpenPath);
test("test_walkStatements_sendsIfThroughDiamondHandler", test_assertWalkStatementsSendsIfThroughDiamondHandler);
test("test_walkStatements_sendsWhileThroughLoopHandler", test_assertWalkStatementsSendsWhileThroughLoopHandler);
test("test_walkStatements_sendsForOfThroughLoopHandler", test_assertWalkStatementsSendsForOfThroughLoopHandler);
test("test_walkStatements_sendsForInThroughLoopHandler", test_assertWalkStatementsSendsForInThroughLoopHandler);
test("test_walkStatements_sendsForThroughLoopHandler", test_assertWalkStatementsSendsForThroughLoopHandler);
test("test_walkStatements_sendsDoWhileThroughLoopHandler", test_assertWalkStatementsSendsDoWhileThroughLoopHandler);
