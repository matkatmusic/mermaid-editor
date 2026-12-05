// Behavioral checks for scripts/create-mermaid/walk-while-loops.ts. Run alone: bun test ./tests/scripts/create-mermaid-walk-while-loops.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { appendDoStatementToOutcome,appendWhileStatementToOutcome } from "../../scripts/create-mermaid/walk-while-loops.ts";
import { createWalkContext, createWalkOutcome, parseStatements } from "./create-mermaid-test-helpers.ts";

function containsOppositeConditionBox(boxLines: string[]): boolean {
    for (const line of boxLines) {
        const endsWithOppositeCondition = line.endsWith('["index >= total"]');
        if (endsWithOppositeCondition) {
            return true;
        }
    }
    return false;
}

function containsTrueChoiceEdgeToFirstBodyBox(edgeLines: string[]): boolean {
    for (const line of edgeLines) {
        const linksBackToBody = line.endsWith("_Y --> B_step");
        if (linksBackToBody) {
            return true;
        }
    }
    return false;
}

function assertWhileStatementExitsThroughNoChoiceWithOppositeCondition(): void {
    const [statement] = parseStatements("while (index < total) { step(); }");
    const outcome = createWalkOutcome("B_f");
    appendWhileStatementToOutcome(statement as ts.WhileStatement, outcome, createWalkContext());
    assert.ok(containsOppositeConditionBox(outcome.boxLines));
    assert.equal(outcome.openPaths.length, 1);
    assert.equal(outcome.openPaths[0][1].endsWith("_N"), true);
}

function assertDoStatementLinksTrueChoiceBackToFirstBodyBox(): void {
    const [statement] = parseStatements("do { step(); } while (more);");
    const outcome = createWalkOutcome("B_f");
    appendDoStatementToOutcome(statement as ts.DoStatement, outcome, createWalkContext());
    assert.ok(containsTrueChoiceEdgeToFirstBodyBox(outcome.edgeLines));
    assert.equal(outcome.firstBoxId, "B_step");
}

test("test_walkWhileStatement_exitsThroughNoChoiceWithOppositeCondition", assertWhileStatementExitsThroughNoChoiceWithOppositeCondition);

test("test_appendDoStatementToOutcome_linksTrueChoiceBackToFirstBodyBox", assertDoStatementLinksTrueChoiceBackToFirstBodyBox);
