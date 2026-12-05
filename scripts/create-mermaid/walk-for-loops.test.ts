import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { appendForOfOrInStatement, appendForStatement } from "./walk-for-loops.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "../../tests/scripts/create-mermaid-test-helpers.ts";

function test_assertForOfLoopsBodyBackToDiamondAndExitsThroughNoChoice(): void {
    const [statement] = parseStatements("for (const item of items) { use(item); }");
    const outcome = createWalkOutcome("B_f");
    appendForOfOrInStatement(statement as ts.ForOfStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, [
        "B_f --> Q_for_item_of_items",
        "Q_for_item_of_items --> Q_CHOICE_for_item_of_items_Y --> B_use_item --> Q_for_item_of_items",
    ]);
    assert.deepEqual(outcome.openPaths, [["Q_for_item_of_items", "Q_CHOICE_for_item_of_items_N"]]);
}

function test_assertForInLoopUsesInKeyword(): void {
    const [statement] = parseStatements("for (const key in table) { use(key); }");
    const outcome = createWalkOutcome("B_f");
    appendForOfOrInStatement(statement as ts.ForInStatement, outcome, createWalkContext());
    assert.equal(outcome.boxLines[0], 'Q_for_key_in_table{"for (const key in table)"}');
}

function test_assertForLoopLabelsNoChoiceWithOppositeCondition(): void {
    const [statement] = parseStatements("for (let i = 0; i < 3; i++) { use(i); }");
    const outcome = createWalkOutcome("B_f");
    appendForStatement(statement as ts.ForStatement, outcome, createWalkContext());
    let hasOppositeConditionLabel = false;
    for (const line of outcome.boxLines) {
        const isOppositeConditionLine = line.endsWith('["i >= 3"]');
        if (isOppositeConditionLine) {
            hasOppositeConditionLabel = true;
        }
    }
    assert.equal(hasOppositeConditionLabel, true);
    assert.equal(outcome.openPaths.length, 1);
}

test("test_walkForOfOrInStatement_loopsBodyBackToDiamondAndExitsThroughNoChoice", test_assertForOfLoopsBodyBackToDiamondAndExitsThroughNoChoice);
test("test_walkForOfOrInStatement_usesInKeywordForForInLoop", test_assertForInLoopUsesInKeyword);
test("test_walkForStatement_labelsNoChoiceWithOppositeCondition", test_assertForLoopLabelsNoChoiceWithOppositeCondition);
