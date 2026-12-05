import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeAndWaitForScrollEnd, executeExpression, send } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

interface VisibleHistoryMeasurement {
    historyHeight: number;
    historyFirstId?: string;
    hasClickedQuestion: boolean;
    hasChosenAnswer: boolean;
    clickedQuestionVisible: boolean;
    chosenAnswerVisible: boolean;
}

interface ChoiceGeometry {
    screenBottom: number;
    choiceBottoms: number[];
    choiceTops: number[];
}

function readPuzzleSolverRules(): string {
    return readFileSync(join(import.meta.dirname, "..", "..", "puzzle-solver-rules-current.fixture.mmd"), "utf8");
}

function getClickedQuestionId(): string {
    return "Q_EVENT_REMOVAL_TIME_VS_GIT_HASH";
}

function getChosenChoiceId(): string {
    return "Q_CHOICE_EVENT_REMOVAL_TIME_VS_GIT_HASH_AFTER";
}

function getNormalWindowHeight(): number {
    return 1000;
}

function getShortWindowHeight(): number {
    return 800;
}

async function openPuzzleSolverRules() {
    await resetEditorFixture();
    await executeExpression(`renderOpenedFile('/tmp/puzzle-solver-rules.mmd', ${JSON.stringify(readPuzzleSolverRules())})`);
    // await waitMilliseconds(1500);
}

async function dispatchClickOnClickedQuestion() {
    await dispatchNodeClick(getClickedQuestionId());
}

async function dispatchClickOnAnyEventLeftQuestion() {
    await dispatchNodeClick("Q_PUZZLE_ANY_EVENT_LEFT");
}

async function dispatchClickOnChosenChoiceButton() {
    await executeExpression(`document.querySelector('#phoneDiagram button[data-choose="${getChosenChoiceId()}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
}

async function executeChosenChoiceClickAndWaitForRender() {
    await executeAndWaitForRender(dispatchClickOnChosenChoiceButton);
}

async function executeChooseAfterAndWaitForScrollEnd() {
    // await executeAndWaitForScrollEnd('#output', () => executeAndWaitForRender(() => executeExpression(`document.querySelector('#phoneDiagram button[data-choose="${getChosenChoiceId()}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`)));
    await executeAndWaitForScrollEnd('#output', executeChosenChoiceClickAndWaitForRender);
}

async function executeQuestionClickThenChooseAfter() {
    // await dispatchNodeClick(CLICKED_QUESTION_ID);
    // await waitMilliseconds(1000);
    await executeAndWaitForRender(dispatchClickOnClickedQuestion);
    // await executeExpression(`document.querySelector('#phoneDiagram button[data-choose="${CHOSEN_CHOICE_ID}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    // await waitMilliseconds(1000);
    await executeChooseAfterAndWaitForScrollEnd();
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

async function measureVisibleHistory(): Promise<VisibleHistoryMeasurement> {
    const scriptParts = [getHistoryScriptSetup(), getHistoryScriptNodes(), getHistoryScriptVisibilityCheck(), getHistoryScriptResult()];
    const script = scriptParts.join("\n        ");
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {\n        ${script}\n    })())`));
}

async function measureChoiceGeometry(): Promise<ChoiceGeometry> {
    // const choiceGeometry = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const phone = document.getElementById('phoneOutput').getBoundingClientRect();
        const screenBottom = phone.bottom - parseFloat(getComputedStyle(document.getElementById('phoneOutput')).borderBottomWidth);
        const choices = [...document.querySelectorAll('#phoneFooter .phone-choice')].map(el => el.getBoundingClientRect());
        return { screenBottom, choiceBottoms: choices.map(r => r.bottom), choiceTops: choices.map(r => r.top) };
    })())`));
}

async function readPhoneHistoryIds(): Promise<string[]> {
    // const idsAfterClick = await executeExpression("JSON.stringify([...document.querySelectorAll('#phoneHistory [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
    const idsJson = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneHistory [data-node-id]')].map(el => el.dataset.nodeId))");
    return JSON.parse(idsJson) as string[];
}

function assertHistoryShowsClickedQuestionAndChosenAnswer(measured: VisibleHistoryMeasurement) {
    assert.ok(measured.historyHeight >= 150, JSON.stringify(measured));
    assert.ok(measured.clickedQuestionVisible, JSON.stringify(measured));
    assert.ok(measured.chosenAnswerVisible, JSON.stringify(measured));
}

async function assertClickingADeepDecisionThenChoosingKeepsPathVisible() {
    // Step: open the puzzle diagram; click a decision deep in the tree.
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: getNormalWindowHeight(), deviceScaleFactor: 1, mobile: false });
    await openPuzzleSolverRules();
    await executeAndWaitForRender(dispatchClickOnClickedQuestion);
    // Step: the phone history starts at the start node and holds the path down to the clicked decision.
    assert.equal((await readPhoneHistoryIds())[0], "B_LAUNCH");
    // Step: choose "after"; the walk continues to the next open decision.
    await executeChooseAfterAndWaitForScrollEnd();
    // Step: the history shows the clicked decision and chosen answer inside the visible part.
    const measured = await measureVisibleHistory();
    assert.equal(measured.historyFirstId, "B_LAUNCH", JSON.stringify(measured));
    assert.ok(measured.hasClickedQuestion, JSON.stringify(measured));
    assert.ok(measured.hasChosenAnswer, JSON.stringify(measured));
    assertHistoryShowsClickedQuestionAndChosenAnswer(measured);
}

async function assertClickingADecisionWithManyBlocksKeepsChoicesInsidePhoneScreen() {
    // Step: a short window; click a decision whose six lead-in blocks are shown above it (task 82 picture).
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: getShortWindowHeight(), deviceScaleFactor: 1, mobile: false });
    await openPuzzleSolverRules();
    // await dispatchNodeClick("Q_PUZZLE_ANY_EVENT_LEFT");
    // await waitMilliseconds(1000);
    await executeAndWaitForRender(dispatchClickOnAnyEventLeftQuestion);
    const choiceGeometry = await measureChoiceGeometry();
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: getNormalWindowHeight(), deviceScaleFactor: 1, mobile: false });
    // Step: both choices end inside the phone screen without the user scrolling.
    assert.equal(choiceGeometry.choiceBottoms.length, 2, JSON.stringify(choiceGeometry));
    for (const choiceBottom of choiceGeometry.choiceBottoms)
        assert.ok(choiceBottom <= choiceGeometry.screenBottom, JSON.stringify(choiceGeometry));
}

async function assertClickingADeepDecisionInAShortWindowKeepsPathVisibleAndChoicesInsidePhoneScreen() {
    // Step: a short window; click the decision, then choose "after".
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: getShortWindowHeight(), deviceScaleFactor: 1, mobile: false });
    await openPuzzleSolverRules();
    await executeQuestionClickThenChooseAfter();
    const measured = await measureVisibleHistory();
    // Step: every choice button of the open decision ends inside the phone screen (the phone border is 8px).
    const choiceGeometry = await measureChoiceGeometry();
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: getNormalWindowHeight(), deviceScaleFactor: 1, mobile: false });
    assert.ok(choiceGeometry.choiceBottoms.length >= 2, JSON.stringify(choiceGeometry));
    for (const choiceBottom of choiceGeometry.choiceBottoms)
        assert.ok(choiceBottom <= choiceGeometry.screenBottom, JSON.stringify(choiceGeometry));
    // Step: the history still shows the clicked decision and the chosen answer.
    assertHistoryShowsClickedQuestionAndChosenAnswer(measured);
}

function registerPhoneClickedPathHistoryTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_deep_decision_then_choosing_keeps_the_path_to_it_visible_in_the_phone_history", assertClickingADeepDecisionThenChoosingKeepsPathVisible);
    test("test_clicking_a_decision_with_many_blocks_before_it_keeps_its_choices_inside_the_phone_screen", assertClickingADecisionWithManyBlocksKeepsChoicesInsidePhoneScreen);
    test("test_clicking_a_deep_decision_in_a_short_window_keeps_the_path_visible_and_the_choices_inside_the_phone_screen", assertClickingADeepDecisionInAShortWindowKeepsPathVisibleAndChoicesInsidePhoneScreen);
}

describe("phone clicked path history", registerPhoneClickedPathHistoryTests);
