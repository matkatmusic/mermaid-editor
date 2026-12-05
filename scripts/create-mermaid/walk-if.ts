import type ts from "typescript";
import { computeBaseId, convertLabelToEscapedText } from "./statement-ids.ts";
import { getBranchStatements } from "./statement-labels.ts";
import { buildStatementsOutcome } from "./walk-statements.ts";
import type { WalkContext, WalkOutcome } from "./walk-types.ts";

function addDiamondAndChoiceBoxes(outcome: WalkOutcome, conditionText: string, diamondId: string, yesId: string, noId: string): void {
    if (outcome.firstBoxId === null) {
        outcome.firstBoxId = diamondId;
    }
    outcome.boxLines.push(`${diamondId}{"if( ${convertLabelToEscapedText(conditionText)} )"}`);
    // outcome.boxLines.push(`${yesId}["if( ${convertLabelToEscapedText(conditionText)} ): TRUE"]`);
    outcome.boxLines.push(`${yesId}["TRUE"]`);
    // outcome.boxLines.push(`${noId}["if( ${convertLabelToEscapedText(conditionText)} ): FALSE"]`);
    outcome.boxLines.push(`${noId}["FALSE"]`);
}

function appendDiamondToOpenPaths(outcome: WalkOutcome, diamondId: string): void {
    for (const path of outcome.openPaths) {
        path.push(diamondId);
        outcome.edgeLines.push(path.join(" --> "));
    }
}

function mergeBranchOutcome(outcome: WalkOutcome, branchOutcome: WalkOutcome): void {
    outcome.boxLines.push(...branchOutcome.boxLines);
    outcome.edgeLines.push(...branchOutcome.edgeLines);
    outcome.exitIds.push(...branchOutcome.exitIds);
    outcome.callSites.push(...branchOutcome.callSites);
}

export function addIfStatementToOutcome(statement: ts.IfStatement, outcome: WalkOutcome, ctx: WalkContext): void {
    const conditionText = statement.expression.getText();
    const baseId = computeBaseId(conditionText);
    const diamondId = `Q_${baseId}`;
    const yesId = `Q_CHOICE_${baseId}_Y`;
    const noId = `Q_CHOICE_${baseId}_N`;
    addDiamondAndChoiceBoxes(outcome, conditionText, diamondId, yesId, noId);
    appendDiamondToOpenPaths(outcome, diamondId);
    const thenOutcome = buildStatementsOutcome([[diamondId, yesId]], getBranchStatements(statement.thenStatement), ctx);
    mergeBranchOutcome(outcome, thenOutcome);
    const elseStatements = statement.elseStatement !== undefined ? getBranchStatements(statement.elseStatement) : [];
    const elseOutcome = buildStatementsOutcome([[diamondId, noId]], elseStatements, ctx);
    mergeBranchOutcome(outcome, elseOutcome);
    outcome.openPaths = [...thenOutcome.openPaths, ...elseOutcome.openPaths];
}
