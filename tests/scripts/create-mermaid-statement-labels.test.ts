// Behavioral checks for scripts/create-mermaid/statement-labels.ts. Run alone: bun test ./tests/scripts/create-mermaid-statement-labels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateFinalId, getBranchStatements, getCalleeName, collectBaseIds, getStatementRecord } from "../../scripts/create-mermaid/statement-labels.ts";
import { createWalkContext, parseStatements } from "./create-mermaid-test-helpers.ts";

function test_getCalleeName_findsCallInsideAwaitedVariableDeclaration() {
    const [statement] = parseStatements("const raw = await read(path);");
    assert.equal(getCalleeName(statement), "read");
}
test("test_calleeName_findsCallInsideAwaitedVariableDeclaration", test_getCalleeName_findsCallInsideAwaitedVariableDeclaration);

function test_getCalleeName_returnsNullForNonCallStatement() {
    const [statement] = parseStatements("count += 1;");
    assert.equal(getCalleeName(statement), null);
}
test("test_calleeName_returnsNullForNonCallStatement", test_getCalleeName_returnsNullForNonCallStatement);

function test_getStatementRecord_appendsImportSpecifierToLabelOfImportedCall() {
    const [statement] = parseStatements("load(path);");
    const record = getStatementRecord(statement, new Map([["load", "./load.ts"]]));
    assert.deepEqual(record, { baseId: "load_path", label: "load(path)<br/>./load.ts" });
}
test("test_statementRecord_appendsImportSpecifierToLabelOfImportedCall", test_getStatementRecord_appendsImportSpecifierToLabelOfImportedCall);

function test_getBranchStatements_unwrapsBlockAndWrapsSingleStatement() {
    const [blockStatement, singleStatement] = parseStatements("{ a(); b(); }\nc();");
    assert.equal(getBranchStatements(blockStatement).length, 2);
    assert.equal(getBranchStatements(singleStatement).length, 1);
}
test("test_branchStatements_unwrapsBlockAndWrapsSingleStatement", test_getBranchStatements_unwrapsBlockAndWrapsSingleStatement);

function test_collectBaseIds_countsRepeatedStatementsInsideIfBranches() {
    const counts = new Map<string, number>();
    collectBaseIds(parseStatements("go();\nif (x) { go(); } else { stop(); }"), counts);
    assert.deepEqual([...counts], [["go", 2], ["stop", 1]]);
}
test("test_collectBaseIds_countsRepeatedStatementsInsideIfBranches", test_collectBaseIds_countsRepeatedStatementsInsideIfBranches);

function test_getFinalId_numbersOccurrencesOnlyWhenIdRepeats() {
    const ctx = createWalkContext();
    ctx.totalCounts.set("go", 2);
    ctx.totalCounts.set("stop", 1);
    assert.equal(generateFinalId("go", ctx), "B_go1");
    assert.equal(generateFinalId("go", ctx), "B_go2");
    assert.equal(generateFinalId("stop", ctx), "B_stop");
}
test("test_assignFinalId_numbersOccurrencesOnlyWhenIdRepeats", test_getFinalId_numbersOccurrencesOnlyWhenIdRepeats);
