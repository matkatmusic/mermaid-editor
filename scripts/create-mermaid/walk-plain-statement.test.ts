// Behavioral checks for walk-plain-statement.ts. Run alone: bun test ./scripts/create-mermaid/walk-plain-statement.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendPlainStatementToOutcome } from "./walk-plain-statement.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

test("test_walkPlainStatement_extendsOpenPathAndRecordsCallSite", () => {
    const [statement] = parseStatements("go();");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.boxLines, ['B_go["go()"]']);
    assert.deepEqual(outcome.openPaths, [["B_f", "B_go"]]);
    assert.deepEqual(outcome.callSites, [{ callSiteId: "B_go", callee: "go" }]);
});

test("test_walkPlainStatement_closesPathAndRecordsExitOnReturn", () => {
    const [statement] = parseStatements("return value;");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, ["B_f --> B_return_value"]);
    assert.deepEqual(outcome.openPaths, []);
    assert.deepEqual(outcome.exitIds, ["B_return_value"]);
});

test("test_walkPlainStatement_closesPathAndRecordsExitOnProcessExit", () => {
    const [statement] = parseStatements("process.exit(1);");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.openPaths, []);
    assert.equal(outcome.exitIds.length, 1);
});
