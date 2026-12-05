import ts from "typescript";
import { computeBaseId, convertLabelToEscapedText } from "./statement-ids.ts";
import type { StatementRecord, WalkContext } from "./walk-types.ts";

function getSingleInitializer(node: ts.VariableStatement): ts.Expression | undefined {
    const declarations = node.declarationList.declarations;
    const hasSingleDeclaration = declarations.length === 1;
    if (hasSingleDeclaration) {
        return declarations[0].initializer;
    }
    return undefined;
}

function getStatementExpression(node: ts.Node): ts.Expression | undefined {
    const isExpressionStatement = ts.isExpressionStatement(node);
    if (isExpressionStatement) {
        return node.expression;
    }
    const isReturnStatement = ts.isReturnStatement(node);
    if (isReturnStatement) {
        return node.expression;
    }
    const isVariableStatement = ts.isVariableStatement(node);
    if (isVariableStatement) {
        return getSingleInitializer(node);
    }
    return undefined;
}

function removeAwait(expression: ts.Expression | undefined): ts.Expression | undefined {
    if (expression === undefined) {
        return undefined;
    }
    const isAwaitExpression = ts.isAwaitExpression(expression);
    if (isAwaitExpression) {
        return expression.expression;
    }
    return expression;
}

function getIdentifierCalleeName(expression: ts.Expression): string | null {
    const isCallExpression = ts.isCallExpression(expression);
    if (isCallExpression) {
        const calleeExpression = expression.expression;
        const isIdentifierCallee = ts.isIdentifier(calleeExpression);
        if (isIdentifierCallee) {
            return calleeExpression.text;
        }
    }
    return null;
}

export function getCalleeName(node: ts.Node): string | null {
    const statementExpression = getStatementExpression(node);
    const expression = removeAwait(statementExpression);
    if (expression === undefined) {
        return null;
    }
    return getIdentifierCalleeName(expression);
}

export function getStatementRecord(node: ts.Node, importMap: Map<string, string>): StatementRecord {
    const text = node.getText();
    const label = text.replace(/;\s*$/, "");
    const callee = getCalleeName(node);
    const specifier = callee !== null ? importMap.get(callee) : undefined;
    const finalLabel = specifier !== undefined ? `${convertLabelToEscapedText(label)}<br/>${specifier}` : convertLabelToEscapedText(label);
    return { baseId: computeBaseId(text), label: finalLabel };
}

export function getBranchStatements(node: ts.Statement): readonly ts.Statement[] {
    return ts.isBlock(node) ? node.statements : [node];
}

function isLoopStatement(statement: ts.Node): statement is ts.IterationStatement {
    const isForOf = ts.isForOfStatement(statement);
    const isForIn = ts.isForInStatement(statement);
    const isFor = ts.isForStatement(statement);
    const isWhile = ts.isWhileStatement(statement);
    const isDo = ts.isDoStatement(statement);
    return isForOf || isForIn || isFor || isWhile || isDo;
}

function collectIfBaseIds(statement: ts.IfStatement, counts: Map<string, number>): void {
    collectBaseIds(getBranchStatements(statement.thenStatement), counts);
    const elseStatement = statement.elseStatement;
    const hasElse = elseStatement !== undefined;
    if (hasElse) {
        collectBaseIds(getBranchStatements(elseStatement), counts);
    }
}

function collectStatementBaseIds(statement: ts.Node, counts: Map<string, number>): void {
    const isIf = ts.isIfStatement(statement);
    if (isIf) {
        collectIfBaseIds(statement, counts);
        return;
    }
    const isLoop = isLoopStatement(statement);
    if (isLoop) {
        collectBaseIds(getBranchStatements(statement.statement), counts);
        return;
    }
    const baseId = computeBaseId(statement.getText());
    counts.set(baseId, (counts.get(baseId) ?? 0) + 1);
}

export function collectBaseIds(statements: readonly ts.Node[], counts: Map<string, number>): void {
    for (const statement of statements) {
        collectStatementBaseIds(statement, counts);
    }
}

export function generateFinalId(baseId: string, ctx: WalkContext): string {
    const total = ctx.totalCounts.get(baseId) ?? 0;
    const occurrence = (ctx.runningCounts.get(baseId) ?? 0) + 1;
    ctx.runningCounts.set(baseId, occurrence);
    return total > 1 ? `B_${baseId}${occurrence}` : `B_${baseId}`;
}
