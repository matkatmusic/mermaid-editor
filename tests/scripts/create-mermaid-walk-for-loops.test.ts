// Behavioral checks for scripts/create-mermaid/walk-for-loops.ts. Run alone: bun test ./tests/scripts/create-mermaid-walk-for-loops.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { appendForOfOrInStatement, appendForStatement } from "../../scripts/create-mermaid/walk-for-loops.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "./create-mermaid-test-helpers.ts";

function assertForOfOrInLoopsBodyBackToDiamondAndExitsThroughNoChoice(): void {
    const [statement] = parseStatements("for (const item of items) { use(item); }");
    const outcome = createWalkOutcome("B_f");
    appendForOfOrInStatement(statement as ts.ForOfStatement, outcome, createWalkContext());
    assert.deepEqual(outcome.edgeLines, [
        "B_f --> Q_for_item_of_items",
        "Q_for_item_of_items --> Q_CHOICE_for_item_of_items_Y --> B_use_item --> Q_for_item_of_items",
    ]);
    assert.deepEqual(outcome.openPaths, [["Q_for_item_of_items", "Q_CHOICE_for_item_of_items_N"]]);
}

test("test_walkForOfOrInStatement_loopsBodyBackToDiamondAndExitsThroughNoChoice", assertForOfOrInLoopsBodyBackToDiamondAndExitsThroughNoChoice);

function assertForStatementLabelsNoChoiceWithOppositeCondition(): void {
    const [statement] = parseStatements("for (let i = 0; i < 3; i++) { use(i); }");
    const outcome = createWalkOutcome("B_f");
    appendForStatement(statement as ts.ForStatement, outcome, createWalkContext());
    let hasOppositeConditionLabel = false;
    for (const line of outcome.boxLines) {
        const endsWithOppositeCondition = line.endsWith('["i >= 3"]');
        if (endsWithOppositeCondition) {
            hasOppositeConditionLabel = true;
        }
    }
    assert.ok(hasOppositeConditionLabel);
    assert.equal(outcome.openPaths.length, 1);
}

test("test_walkForStatement_labelsNoChoiceWithOppositeCondition", assertForStatementLabelsNoChoiceWithOppositeCondition);
