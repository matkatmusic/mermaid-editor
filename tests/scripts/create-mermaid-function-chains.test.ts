// Behavioral checks for scripts/create-mermaid/functionChains.ts. Run alone: bun test ./tests/scripts/create-mermaid-function-chains.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { getFunctionLikeChains } from "../../scripts/create-mermaid/functionChains.ts";
import { getRelativeImportMap } from "../../scripts/create-mermaid/importMap.ts";
import { parseStatements } from "./create-mermaid-test-helpers.ts";

function assert_functionLikeChains_labelsFunctionDeclarationWithParameters() {
    const [statement] = parseStatements("function load(path: string) { read(path); }");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_load", label: "load(path: string)" });
}
test("test_functionLikeChains_labelsFunctionDeclarationWithParameters", assert_functionLikeChains_labelsFunctionDeclarationWithParameters);

function assert_functionLikeChains_labelsClassMethodsWithDoubleColon() {
    const [statement] = parseStatements("class Box { open(door: string) { latch(door); } }");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_Box_open", label: "Box::open(door: string)" });
}
test("test_functionLikeChains_labelsClassMethodsWithDoubleColon", assert_functionLikeChains_labelsClassMethodsWithDoubleColon);

function assert_functionLikeChains_returnsNullForPlainStatement() {
    const [statement] = parseStatements("go();");
    assert.equal(getFunctionLikeChains(statement, new Map()), null);
}
test("test_functionLikeChains_returnsNullForPlainStatement", assert_functionLikeChains_returnsNullForPlainStatement);

function assert_relativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly() {
    const sourceFile = ts.createSourceFile("t.ts", 'import main, { a, b as c } from "./mod.ts";\nimport ts from "typescript";', ts.ScriptTarget.Latest, true);
    assert.deepEqual([...getRelativeImportMap(sourceFile)], [["main", "./mod.ts"], ["a", "./mod.ts"], ["c", "./mod.ts"]]);
}
test("test_relativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly", assert_relativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly);
