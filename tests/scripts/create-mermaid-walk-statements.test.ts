// Behavioral checks for scripts/create-mermaid/walk-statements.ts. Run alone: bun test ./tests/scripts/create-mermaid-walk-statements.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStatementsOutcome } from "../../scripts/create-mermaid/walk-statements.ts";
import { createWalkContext, parseStatements } from "./create-mermaid-test-helpers.ts";

function test_assertWalkStatementsChainsPlainStatementsIntoOneOpenPath(): void {
    const outcome = buildStatementsOutcome([["B_f"]], parseStatements("first();\nsecond();"), createWalkContext());
    assert.deepEqual(outcome.openPaths, [["B_f", "B_first", "B_second"]]);
    assert.equal(outcome.firstBoxId, "B_first");
}
test("test_walkStatements_chainsPlainStatementsIntoOneOpenPath", test_assertWalkStatementsChainsPlainStatementsIntoOneOpenPath);

function test_assertWalkStatementsSendsIfThroughDiamondHandler(): void {
    const outcome = buildStatementsOutcome([["B_f"]], parseStatements("if (ready) { go(); }"), createWalkContext());
    assert.equal(outcome.firstBoxId, "Q_ready");
    assert.equal(outcome.openPaths.length, 2);
}
test("test_walkStatements_sendsIfThroughDiamondHandler", test_assertWalkStatementsSendsIfThroughDiamondHandler);
