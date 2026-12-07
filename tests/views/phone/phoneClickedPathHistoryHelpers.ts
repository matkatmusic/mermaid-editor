import assert from "node:assert/strict";
import { executeExpression } from "../../cdp.ts";

export interface VisibleHistoryMeasurement {
    historyHeight: number;
    historyFirstId?: string;
    hasClickedQuestion: boolean;
    hasChosenAnswer: boolean;
    clickedQuestionVisible: boolean;
    chosenAnswerVisible: boolean;
}

export function getClickedQuestionId(): string {
    return "Q_EVENT_REMOVAL_TIME_VS_GIT_HASH";
}

export function getChosenChoiceId(): string {
    return "Q_CHOICE_EVENT_REMOVAL_TIME_VS_GIT_HASH_AFTER";
}

function getHistoryScriptSetup(): string {
    return `const history = document.getElementById('phoneHistory');
        const historyRect = history.getBoundingClientRect();
        const historyIds = [...history.querySelectorAll('[data-node-id]')].map(el => el.dataset.nodeId);`;
}

function getHistoryScriptNodes(): string {
    return `const clickedQuestion = history.querySelector('[data-node-id="${getClickedQuestionId()}"]');
        const chosenAnswer = history.querySelector('.phone-choice-chosen[data-node-id="${getChosenChoiceId()}"]');`;
}

function getHistoryScriptVisibilityCheck(): string {
    return `const isInsideHistoryViewport = (el) => {
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.top >= historyRect.top - 1 && r.bottom <= historyRect.bottom + 1;
        };`;
}

function getHistoryScriptResult(): string {
    return `return {
            historyHeight: Math.round(historyRect.height),
            historyFirstId: historyIds[0],
            hasClickedQuestion: !!clickedQuestion,
            hasChosenAnswer: !!chosenAnswer,
            clickedQuestionVisible: isInsideHistoryViewport(clickedQuestion),
            chosenAnswerVisible: isInsideHistoryViewport(chosenAnswer),
        };`;
}

export async function measureVisibleHistory(): Promise<VisibleHistoryMeasurement> {
    const scriptParts = [getHistoryScriptSetup(), getHistoryScriptNodes(), getHistoryScriptVisibilityCheck(), getHistoryScriptResult()];
    const script = scriptParts.join("\n        ");
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {\n        ${script}\n    })())`));
}

export function assertHistoryShowsClickedQuestionAndChosenAnswer(measured: VisibleHistoryMeasurement) {
    assert.ok(measured.historyHeight >= 150, JSON.stringify(measured));
    assert.ok(measured.clickedQuestionVisible, JSON.stringify(measured));
    assert.ok(measured.chosenAnswerVisible, JSON.stringify(measured));
}
