import { test } from "node:test";
import assert from "node:assert/strict";
import { generateFinalId, getBranchStatements, getCalleeName, collectBaseIds, getStatementRecord } from "./statement-labels.ts";
import { createWalkContext, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

test("test_calleeName_findsCallInsideAwaitedVariableDeclaration", () => {
    const [statement] = parseStatements("const raw = await read(path);");
    assert.equal(getCalleeName(statement), "read");
});

test("test_calleeName_findsCallInsideReturnStatement", () => {
    const [statement] = parseStatements("return build(path);");
    assert.equal(getCalleeName(statement), "build");
});

test("test_calleeName_returnsNullForNonCallStatement", () => {
    const [statement] = parseStatements("count += 1;");
    assert.equal(getCalleeName(statement), null);
});

test("test_statementRecord_appendsImportSpecifierToLabelOfImportedCall", () => {
    const [statement] = parseStatements("load(path);");
    const record = getStatementRecord(statement, new Map([["load", "./load.ts"]]));
    assert.deepEqual(record, { baseId: "load_path", label: "load(path)<br/>./load.ts" });
});

test("test_branchStatements_unwrapsBlockAndWrapsSingleStatement", () => {
    const [blockStatement, singleStatement] = parseStatements("{ a(); b(); }\nc();");
    assert.equal(getBranchStatements(blockStatement).length, 2);
    assert.equal(getBranchStatements(singleStatement).length, 1);
});

test("test_collectBaseIds_countsRepeatedStatementsInsideIfBranches", () => {
    const counts = new Map<string, number>();
    collectBaseIds(parseStatements("go();\nif (x) { go(); } else { stop(); }"), counts);
    assert.deepEqual([...counts], [["go", 2], ["stop", 1]]);
});

test("test_collectBaseIds_countsRepeatedStatementsInsideLoopBodies", () => {
    const counts = new Map<string, number>();
    collectBaseIds(parseStatements("go();\nwhile (x) { go(); }\nfor (const y of z) { stop(); }"), counts);
    assert.deepEqual([...counts], [["go", 2], ["stop", 1]]);
});

test("test_assignFinalId_numbersOccurrencesOnlyWhenIdRepeats", () => {
    const ctx = createWalkContext();
    ctx.totalCounts.set("go", 2);
    ctx.totalCounts.set("stop", 1);
    assert.equal(generateFinalId("go", ctx), "B_go1");
    assert.equal(generateFinalId("go", ctx), "B_go2");
    assert.equal(generateFinalId("stop", ctx), "B_stop");
});
