import { test } from "node:test";
import assert from "node:assert/strict";
import { getFunctionLikeChains } from "./functionChains.ts";
import { parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function assertArrowFunctionWithBlockBodyIsLabeled(): void {
    const [statement] = parseStatements("const load = (path: string) => { read(path); };");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_load", label: "load(path: string)" });
}

function assertExpressionBodyIsSingleStatement(): void {
    const [statement] = parseStatements("const load = (path: string) => read(path);");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.equal(chains?.[0].statements.length, 1);
}

function assertClassMethodsAreLabeledWithDoubleColon(): void {
    const [statement] = parseStatements("class Box { open(door: string) { latch(door); } }");
    const chains = getFunctionLikeChains(statement, new Map());
    assert.deepEqual(chains?.[0].topBox, { id: "B_Box_open", label: "Box::open(door: string)" });
}

function assertEmptyFunctionBodyGivesEmptyChains(): void {
    const [statement] = parseStatements("function idle() {}");
    assert.deepEqual(getFunctionLikeChains(statement, new Map()), []);
}

function assertPlainStatementGivesNull(): void {
    const [statement] = parseStatements("go();");
    assert.equal(getFunctionLikeChains(statement, new Map()), null);
}

test("test_functionLikeChains_labelsArrowFunctionWithBlockBody", assertArrowFunctionWithBlockBodyIsLabeled);

test("test_functionLikeChains_usesExpressionBodyAsSingleStatement", assertExpressionBodyIsSingleStatement);

test("test_functionLikeChains_labelsClassMethodsWithDoubleColon", assertClassMethodsAreLabeledWithDoubleColon);

test("test_functionLikeChains_returnsEmptyChainsForEmptyFunctionBody", assertEmptyFunctionBodyGivesEmptyChains);

test("test_functionLikeChains_returnsNullForPlainStatement", assertPlainStatementGivesNull);
