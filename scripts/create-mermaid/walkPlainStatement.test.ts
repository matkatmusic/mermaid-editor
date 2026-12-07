// Behavioral checks for walkPlainStatement.ts. Run alone: bun test ./scripts/create-mermaid/walkPlainStatement.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendPlainStatementToOutcome } from "./walkPlainStatement.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function test_assertPlainCallExtendsOpenPathAndRecordsCallSite(): void {
    const [statement] = parseStatements("go();");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.boxLines, ['B_go["go()"]']);
    assert.deepEqual(outcome.openPaths, [["B_f", "B_go"]]);
    assert.deepEqual(outcome.callSites, [{ callSiteId: "B_go", callee: "go" }]);
}

function test_assertReturnClosesPathAndRecordsExit(): void {
    const [statement] = parseStatements("return value;");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, ["B_f --> B_return_value"]);
    assert.deepEqual(outcome.openPaths, []);
    assert.deepEqual(outcome.exitIds, ["B_return_value"]);
}

function test_assertProcessExitClosesPathAndRecordsExit(): void {
    const [statement] = parseStatements("process.exit(1);");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.openPaths, []);
    assert.equal(outcome.exitIds.length, 1);
}

test("test_walkPlainStatement_extendsOpenPathAndRecordsCallSite", test_assertPlainCallExtendsOpenPathAndRecordsCallSite);
test("test_walkPlainStatement_closesPathAndRecordsExitOnReturn", test_assertReturnClosesPathAndRecordsExit);
test("test_walkPlainStatement_closesPathAndRecordsExitOnProcessExit", test_assertProcessExitClosesPathAndRecordsExit);
