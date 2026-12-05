import ts from "typescript";
import { generateFinalId, getCalleeName, getStatementRecord } from "./statement-labels.ts";
import type { WalkContext, WalkOutcome } from "./walk-types.ts";

function getCalledPropertyAccess(statement: ts.Node): ts.PropertyAccessExpression | null {
    const isExpressionStatement = ts.isExpressionStatement(statement);
    if (!isExpressionStatement) {
        return null;
    }
    const call = statement.expression;
    const isCall = ts.isCallExpression(call);
    if (!isCall) {
        return null;
    }
    const target = call.expression;
    const isPropertyAccess = ts.isPropertyAccessExpression(target);
    return isPropertyAccess ? target : null;
}

function isProcessExitStatement(statement: ts.Node): boolean {
    const target = getCalledPropertyAccess(statement);
    if (target === null) {
        return false;
    }
    const isIdentifierObject = ts.isIdentifier(target.expression);
    if (!isIdentifierObject) {
        return false;
    }
    const isProcessObject = target.expression.text === "process";
    const isExitMethod = target.name.text === "exit";
    return isProcessObject && isExitMethod;
}

function appendBoxLine(outcome: WalkOutcome, label: string, finalId: string): void {
    if (outcome.firstBoxId === null) {
        outcome.firstBoxId = finalId;
    }
    outcome.boxLines.push(`${finalId}["${label}"]`);
}

function addExitAndCallSite(statement: ts.Node, outcome: WalkOutcome, finalId: string, isTerminal: boolean): void {
    if (isTerminal) {
        outcome.exitIds.push(finalId);
    }
    const callee = getCalleeName(statement);
    if (callee !== null) {
        outcome.callSites.push({ callSiteId: finalId, callee });
    }
}

function emitOpenPathEdges(outcome: WalkOutcome, finalId: string, isTerminal: boolean): void {
    const hasBranches = outcome.openPaths.length > 1;
    const shouldEmitEdges = hasBranches || isTerminal;
    if (shouldEmitEdges) {
        for (const path of outcome.openPaths) {
            outcome.edgeLines.push(path.join(" --> "));
        }
        outcome.openPaths = isTerminal ? [] : [[finalId]];
    }
}

export function appendPlainStatementToOutcome(statement: ts.Node, outcome: WalkOutcome, ctx: WalkContext): void {
    const record = getStatementRecord(statement, ctx.importMap);
    const finalId = generateFinalId(record.baseId, ctx);
    appendBoxLine(outcome, record.label, finalId);
    const isReturnOrThrow = ts.isReturnStatement(statement) || ts.isThrowStatement(statement);
    const isTerminal = isReturnOrThrow || isProcessExitStatement(statement);
    addExitAndCallSite(statement, outcome, finalId, isTerminal);
    for (const path of outcome.openPaths) {
        path.push(finalId);
    }
    emitOpenPathEdges(outcome, finalId, isTerminal);
}
