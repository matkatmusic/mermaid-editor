// Behavioral checks for create-mermaid-test-helpers.ts. Run alone: bun test ./tests/scripts/create-mermaid-test-helpers.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWalkContext, createWalkOutcome, parseStatements } from "./create-mermaid-test-helpers.ts";

function test_parseStatements_returnsOneStatementPerTopLevelStatement() {
    // Scenario: two top-level statements in the source give two parsed statements.
    const statements = parseStatements("const a = 1;\nfoo();");
    assert.equal(statements.length, 2);
}

function test_createWalkContext_returnsEmptyMaps() {
    // Scenario: a fresh walk context has no imports and no counts.
    const context = createWalkContext();
    assert.equal(context.importMap.size, 0);
    assert.equal(context.totalCounts.size, 0);
    assert.equal(context.runningCounts.size, 0);
}

function test_createWalkOutcome_startsWithOneOpenPathAtTheEntryBox() {
    // Scenario: a fresh walk outcome has no lines and one open path holding the entry box id.
    const outcome = createWalkOutcome("B_f");
    assert.deepEqual(outcome.openPaths, [["B_f"]]);
    assert.deepEqual(outcome.boxLines, []);
    assert.deepEqual(outcome.edgeLines, []);
    assert.equal(outcome.firstBoxId, null);
}

test("test_parseStatements_returnsOneStatementPerTopLevelStatement", test_parseStatements_returnsOneStatementPerTopLevelStatement);
test("test_createWalkContext_returnsEmptyMaps", test_createWalkContext_returnsEmptyMaps);
test("test_createWalkOutcome_startsWithOneOpenPathAtTheEntryBox", test_createWalkOutcome_startsWithOneOpenPathAtTheEntryBox);
