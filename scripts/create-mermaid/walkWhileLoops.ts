import type ts from "typescript";
import { computeOppositeCondition } from "./oppositeCondition.ts";
import { computeBaseId, convertLabelToEscapedText } from "./statementIds.ts";
import { getBranchStatements } from "./statementLabels.ts";
import { buildStatementsOutcome } from "./walkStatements.ts";
import type { WalkContext, WalkOutcome } from "./walkTypes.ts";

interface LoopChoiceIds {
    headerText: string;
    diamondId: string;
    yesId: string;
    noId: string;
}

function createLoopChoiceIds(conditionText: string): LoopChoiceIds {
    const headerText = `while (${conditionText})`;
    const idPart = `while_${computeBaseId(headerText)}`;
    const diamondId = `Q_${idPart}`;
    const yesId = `Q_CHOICE_${idPart}_Y`;
    const noId = `Q_CHOICE_${idPart}_N`;
    return { headerText, diamondId, yesId, noId };
}

function appendLoopChoiceBoxes(outcome: WalkOutcome, conditionText: string, ids: LoopChoiceIds): void {
    outcome.boxLines.push(`${ids.diamondId}{"${convertLabelToEscapedText(ids.headerText)}"}`);
    outcome.boxLines.push(`${ids.yesId}["${convertLabelToEscapedText(conditionText)}"]`);
    outcome.boxLines.push(`${ids.noId}["${convertLabelToEscapedText(computeOppositeCondition(conditionText))}"]`);
}

function appendPathEdgesEndingAtDiamond(outcome: WalkOutcome, paths: string[][], diamondId: string): void {
    for (const path of paths) {
        path.push(diamondId);
        outcome.edgeLines.push(path.join(" --> "));
    }
}

function appendBodyOutcome(outcome: WalkOutcome, bodyOutcome: WalkOutcome): void {
    outcome.boxLines.push(...bodyOutcome.boxLines);
    outcome.edgeLines.push(...bodyOutcome.edgeLines);
    outcome.exitIds.push(...bodyOutcome.exitIds);
    outcome.callSites.push(...bodyOutcome.callSites);
}

export function appendWhileStatementToOutcome(statement: ts.WhileStatement, outcome: WalkOutcome, ctx: WalkContext): void {
    const conditionText = statement.expression.getText();
    const ids = createLoopChoiceIds(conditionText);
    if (outcome.firstBoxId === null) {
        outcome.firstBoxId = ids.diamondId;
    }
    appendLoopChoiceBoxes(outcome, conditionText, ids);
    appendPathEdgesEndingAtDiamond(outcome, outcome.openPaths, ids.diamondId);
    const bodyOutcome = buildStatementsOutcome([[ids.diamondId, ids.yesId]], getBranchStatements(statement.statement), ctx);
    appendBodyOutcome(outcome, bodyOutcome);
    appendPathEdgesEndingAtDiamond(outcome, bodyOutcome.openPaths, ids.diamondId);
    outcome.openPaths = [[ids.diamondId, ids.noId]];
}

export function appendDoStatementToOutcome(statement: ts.DoStatement, outcome: WalkOutcome, ctx: WalkContext): void {
    const bodyOutcome = buildStatementsOutcome(outcome.openPaths, getBranchStatements(statement.statement), ctx);
    appendBodyOutcome(outcome, bodyOutcome);
    if (outcome.firstBoxId === null) {
        outcome.firstBoxId = bodyOutcome.firstBoxId;
    }
    const conditionText = statement.expression.getText();
    const ids = createLoopChoiceIds(conditionText);
    appendLoopChoiceBoxes(outcome, conditionText, ids);
    appendPathEdgesEndingAtDiamond(outcome, bodyOutcome.openPaths, ids.diamondId);
    if (bodyOutcome.firstBoxId !== null) {
        outcome.edgeLines.push(`${ids.diamondId} --> ${ids.yesId} --> ${bodyOutcome.firstBoxId}`);
    }
    outcome.openPaths = [[ids.diamondId, ids.noId]];
}
