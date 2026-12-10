import ts from "typescript";
import { appendForOfOrInStatement, appendForStatement } from "./walkForLoops.ts";
import { addIfStatementToOutcome } from "./walkIf.ts";
import { appendPlainStatementToOutcome } from "./walkPlainStatement.ts";
import { appendDoStatementToOutcome,appendWhileStatementToOutcome } from "./walkWhileLoops.ts";
import type { WalkContext, WalkOutcome } from "./walkTypes.ts";

function dispatchWhileOrDoStatementWalk(statement: ts.Node, outcome: WalkOutcome, ctx: WalkContext): void {
    const isWhileStatement = ts.isWhileStatement(statement);
    if (isWhileStatement) {
        appendWhileStatementToOutcome(statement, outcome, ctx);
        return;
    }
    const isDoStatement = ts.isDoStatement(statement);
    if (isDoStatement) {
        appendDoStatementToOutcome(statement, outcome, ctx);
        return;
    }
    appendPlainStatementToOutcome(statement, outcome, ctx);
}

function dispatchForInOrForStatementWalk(statement: ts.Node, outcome: WalkOutcome, ctx: WalkContext): void {
    const isForInStatement = ts.isForInStatement(statement);
    if (isForInStatement) {
        appendForOfOrInStatement(statement, outcome, ctx);
        return;
    }
    const isForStatement = ts.isForStatement(statement);
    if (isForStatement) {
        appendForStatement(statement, outcome, ctx);
        return;
    }
    dispatchWhileOrDoStatementWalk(statement, outcome, ctx);
}

function dispatchStatementWalk(statement: ts.Node, outcome: WalkOutcome, ctx: WalkContext): void {
    const isIfStatement = ts.isIfStatement(statement);
    if (isIfStatement) {
        addIfStatementToOutcome(statement, outcome, ctx);
        return;
    }
    const isForOfStatement = ts.isForOfStatement(statement);
    if (isForOfStatement) {
        appendForOfOrInStatement(statement, outcome, ctx);
        return;
    }
    dispatchForInOrForStatementWalk(statement, outcome, ctx);
}

export function buildStatementsOutcome(entryPaths: string[][], statements: readonly ts.Node[], ctx: WalkContext): WalkOutcome {
    const outcome: WalkOutcome = { boxLines: [], edgeLines: [], openPaths: entryPaths, firstBoxId: null, exitIds: [], callSites: [] };
    for (const statement of statements) {
        dispatchStatementWalk(statement, outcome, ctx);
    }
    return outcome;
}
