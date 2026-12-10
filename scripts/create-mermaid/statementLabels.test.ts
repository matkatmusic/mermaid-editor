import { test } from "node:test";
import assert from "node:assert/strict";
import { generateFinalId, getBranchStatements, getCalleeName, collectBaseIds, getStatementRecord } from "./statementLabels.ts";
import { createWalkContext, parseStatements } from "../../tests/scripts/createMermaidTestHelpers.ts";

function test_getCalleeName_findsCallInsideAwaitedVariableDeclaration(): void {
    const [statement] = parseStatements("const raw = await read(path);");
    assert.equal(getCalleeName(statement), "read");
}
test("test_getCalleeName_findsCallInsideAwaitedVariableDeclaration", test_getCalleeName_findsCallInsideAwaitedVariableDeclaration);

function test_getCalleeName_findsCallInsideReturnStatement(): void {
    const [statement] = parseStatements("return build(path);");
    assert.equal(getCalleeName(statement), "build");
}
test("test_getCalleeName_findsCallInsideReturnStatement", test_getCalleeName_findsCallInsideReturnStatement);

function test_getCalleeName_returnsNullForNonCallStatement(): void {
    const [statement] = parseStatements("count += 1;");
    assert.equal(getCalleeName(statement), null);
}
test("test_getCalleeName_returnsNullForNonCallStatement", test_getCalleeName_returnsNullForNonCallStatement);

function test_getStatementRecord_appendsImportSpecifierToLabelOfImportedCall(): void {
    const [statement] = parseStatements("load(path);");
    const record = getStatementRecord(statement, new Map([["load", "./load.ts"]]));
    assert.deepEqual(record, { baseId: "load_path", label: "load(path)<br/>./load.ts" });
}
test("test_getStatementRecord_appendsImportSpecifierToLabelOfImportedCall", test_getStatementRecord_appendsImportSpecifierToLabelOfImportedCall);

function test_getBranchStatements_unwrapsBlockAndWrapsSingleStatement(): void {
    const [blockStatement, singleStatement] = parseStatements("{ a(); b(); }\nc();");
    assert.equal(getBranchStatements(blockStatement).length, 2);
    assert.equal(getBranchStatements(singleStatement).length, 1);
}
test("test_getBranchStatements_unwrapsBlockAndWrapsSingleStatement", test_getBranchStatements_unwrapsBlockAndWrapsSingleStatement);

function test_collectBaseIds_countsRepeatedStatementsInsideIfBranches(): void {
    const counts = new Map<string, number>();
    collectBaseIds(parseStatements("go();\nif (x) { go(); } else { stop(); }"), counts);
    assert.deepEqual([...counts], [["go", 2], ["stop", 1]]);
}
test("test_collectBaseIds_countsRepeatedStatementsInsideIfBranches", test_collectBaseIds_countsRepeatedStatementsInsideIfBranches);

function test_collectBaseIds_countsRepeatedStatementsInsideLoopBodies(): void {
    const counts = new Map<string, number>();
    collectBaseIds(parseStatements("go();\nwhile (x) { go(); }\nfor (const y of z) { stop(); }"), counts);
    assert.deepEqual([...counts], [["go", 2], ["stop", 1]]);
}
test("test_collectBaseIds_countsRepeatedStatementsInsideLoopBodies", test_collectBaseIds_countsRepeatedStatementsInsideLoopBodies);

function test_generateFinalId_numbersOccurrencesOnlyWhenIdRepeats(): void {
    const ctx = createWalkContext();
    ctx.totalCounts.set("go", 2);
    ctx.totalCounts.set("stop", 1);
    assert.equal(generateFinalId("go", ctx), "B_go1");
    assert.equal(generateFinalId("go", ctx), "B_go2");
    assert.equal(generateFinalId("stop", ctx), "B_stop");
}
test("test_generateFinalId_numbersOccurrencesOnlyWhenIdRepeats", test_generateFinalId_numbersOccurrencesOnlyWhenIdRepeats);
