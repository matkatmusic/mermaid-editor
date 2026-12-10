import ts from "typescript";
import { computeOppositeCondition } from "./oppositeCondition.ts";
import { computeBaseId, convertLabelToEscapedText } from "./statementIds.ts";
import { getBranchStatements } from "./statementLabels.ts";
import { buildStatementsOutcome } from "./walkStatements.ts";
import type { WalkContext, WalkOutcome } from "./walkTypes.ts";

interface LoopIds {
    diamondId: string;
    yesId: string;
    noId: string;
}

function computeLoopIds(headerText: string): LoopIds {
    const idPart = `for_${computeBaseId(headerText)}`;
    return { diamondId: `Q_${idPart}`, yesId: `Q_CHOICE_${idPart}_Y`, noId: `Q_CHOICE_${idPart}_N` };
}

function getLoopVariableText(statement: ts.ForOfStatement | ts.ForInStatement): string {
    const isDeclarationList = ts.isVariableDeclarationList(statement.initializer);
    if (isDeclarationList) {
        return statement.initializer.declarations[0].name.getText();
    }
    return statement.initializer.getText();
}

function addLoopBoxes(outcome: WalkOutcome, ids: LoopIds, headerText: string, yesText: string, noText: string): void {
    if (outcome.firstBoxId === null) {
        outcome.firstBoxId = ids.diamondId;
    }
    outcome.boxLines.push(`${ids.diamondId}{"${convertLabelToEscapedText(headerText)}"}`);
    outcome.boxLines.push(`${ids.yesId}["${convertLabelToEscapedText(yesText)}"]`);
    outcome.boxLines.push(`${ids.noId}["${convertLabelToEscapedText(noText)}"]`);
}

function appendOpenPathEdgesToDiamond(outcome: WalkOutcome, diamondId: string): void {
    for (const path of outcome.openPaths) {
        path.push(diamondId);
        outcome.edgeLines.push(path.join(" --> "));
    }
}

function appendLoopBody(body: ts.Statement, ids: LoopIds, outcome: WalkOutcome, ctx: WalkContext): void {
    const bodyOutcome = buildStatementsOutcome([[ids.diamondId, ids.yesId]], getBranchStatements(body), ctx);
    outcome.boxLines.push(...bodyOutcome.boxLines);
    outcome.edgeLines.push(...bodyOutcome.edgeLines);
    for (const path of bodyOutcome.openPaths) {
        path.push(ids.diamondId);
        outcome.edgeLines.push(path.join(" --> "));
    }
    outcome.exitIds.push(...bodyOutcome.exitIds);
    outcome.callSites.push(...bodyOutcome.callSites);
    outcome.openPaths = [[ids.diamondId, ids.noId]];
}

export function appendForOfOrInStatement(statement: ts.ForOfStatement | ts.ForInStatement, outcome: WalkOutcome, ctx: WalkContext): void {
    const loopVariable = getLoopVariableText(statement);
    const iterableText = statement.expression.getText();
    const joinWord = ts.isForOfStatement(statement) ? "of" : "in";
    const headerText = `for (${statement.initializer.getText()} ${joinWord} ${iterableText})`;
    const ids = computeLoopIds(headerText);
    addLoopBoxes(outcome, ids, headerText, `i < ${iterableText}.length; ${loopVariable} = ${iterableText}[i];`, `i >= ${iterableText}.length`);
    appendOpenPathEdgesToDiamond(outcome, ids.diamondId);
    appendLoopBody(statement.statement, ids, outcome, ctx);
}

export function appendForStatement(statement: ts.ForStatement, outcome: WalkOutcome, ctx: WalkContext): void {
    const initText = statement.initializer !== undefined ? statement.initializer.getText() : "";
    const conditionText = statement.condition !== undefined ? statement.condition.getText() : "";
    const incrementorText = statement.incrementor !== undefined ? statement.incrementor.getText() : "";
    const headerText = `for (${initText}; ${conditionText}; ${incrementorText})`;
    const ids = computeLoopIds(headerText);
    addLoopBoxes(outcome, ids, headerText, conditionText, computeOppositeCondition(conditionText));
    appendOpenPathEdgesToDiamond(outcome, ids.diamondId);
    appendLoopBody(statement.statement, ids, outcome, ctx);
}
