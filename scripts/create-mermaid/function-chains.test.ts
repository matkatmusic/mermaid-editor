import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { getFunctionLikeChains, getRelativeImportMap } from "./function-chains.ts";
import { parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

test("test_functionLikeChains_labelsArrowFunctionWithBlockBody", () => {
    const [statement] = parseStatements("const load = (path: string) => { read(path); };");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_load", label: "load(path: string)" });
});

test("test_functionLikeChains_usesExpressionBodyAsSingleStatement", () => {
    const [statement] = parseStatements("const load = (path: string) => read(path);");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.equal(chains?.[0].statements.length, 1);
});

test("test_functionLikeChains_labelsClassMethodsWithDoubleColon", () => {
    const [statement] = parseStatements("class Box { open(door: string) { latch(door); } }");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_Box_open", label: "Box::open(door: string)" });
});

test("test_functionLikeChains_returnsEmptyChainsForEmptyFunctionBody", () => {
    const [statement] = parseStatements("function idle() {}");
    assert.deepEqual(getFunctionLikeChains(statement, new Map()), []);
});

test("test_functionLikeChains_returnsNullForPlainStatement", () => {
    const [statement] = parseStatements("go();");
    assert.equal(getFunctionLikeChains(statement, new Map()), null);
});

test("test_relativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly", () => {
    const sourceFile = ts.createSourceFile("t.ts", 'import main, { a, b as c } from "./mod.ts";\nimport ts from "typescript";', ts.ScriptTarget.Latest, true);
    assert.deepEqual([...getRelativeImportMap(sourceFile)], [["main", "./mod.ts"], ["a", "./mod.ts"], ["c", "./mod.ts"]]);
});
