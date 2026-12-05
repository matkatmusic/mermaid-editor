// Behavioral checks for scripts/create-mermaid/walk-plain-statement.ts. Run alone: bun test ./tests/scripts/create-mermaid-walk-plain-statement.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendPlainStatementToOutcome } from "../../scripts/create-mermaid/walk-plain-statement.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "./create-mermaid-test-helpers.ts";

function assertWalkPlainStatementExtendsOpenPathAndRecordsCallSite() {
    const [statement] = parseStatements("go();");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.boxLines, ['B_go["go()"]']);
    assert.deepEqual(outcome.openPaths, [["B_f", "B_go"]]);
    assert.deepEqual(outcome.callSites, [{ callSiteId: "B_go", callee: "go" }]);
}

function assertWalkPlainStatementClosesPathAndRecordsExitOnReturn() {
    const [statement] = parseStatements("return value;");
    const outcome = createWalkOutcome("B_f");
    appendPlainStatementToOutcome(statement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, ["B_f --> B_return_value"]);
    assert.deepEqual(outcome.openPaths, []);
    assert.deepEqual(outcome.exitIds, ["B_return_value"]);
}

test("test_walkPlainStatement_extendsOpenPathAndRecordsCallSite", assertWalkPlainStatementExtendsOpenPathAndRecordsCallSite);

test("test_walkPlainStatement_closesPathAndRecordsExitOnReturn", assertWalkPlainStatementClosesPathAndRecordsExitOnReturn);
