import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";

interface StartSliceState { activeId?: string; separatorCount: number; maskedCount: number }
interface PhoneWidths { paneWidth: number; questionWidths: number[]; blockWidths: number[] }
interface ChoiceWidths { widths: number[] }
interface MaskedDecisionState { activeId?: string; separatorCount: number; pastIsMasked: boolean; chosen: boolean; declined: boolean }

function parseStartSliceState(json: string) {
    return JSON.parse(json) as StartSliceState;
}

function parsePhoneWidths(json: string) {
    return JSON.parse(json) as PhoneWidths;
}

function parseChoiceWidths(json: string) {
    return JSON.parse(json) as ChoiceWidths;
}

function parseMaskedDecisionState(json: string) {
    return JSON.parse(json) as MaskedDecisionState;
}

function getStartSliceStateScript() {
    return `JSON.stringify((() => {
    const active = document.querySelector('#phoneDiagram [data-active-question]');
    return {
      activeId: active?.dataset.nodeId,
      separatorCount: document.querySelectorAll('#phoneDiagram .phone-separator').length,
      maskedCount: document.querySelectorAll('#phoneDiagram .phone-decision-past').length,
    };
  })())`;
}

function getPhoneWidthsScript() {
    return `JSON.stringify((() => {
    const paneWidth = document.getElementById('phoneDiagram').clientWidth;
    const questionWidths = Array.from(document.querySelectorAll('#phoneDiagram .phone-question')).map(el => el.getBoundingClientRect().width);
    const blockWidths = Array.from(document.querySelectorAll('#phoneDiagram .phone-block')).map(el => el.getBoundingClientRect().width);
    return { paneWidth, questionWidths, blockWidths };
  })())`;
}

function getChoiceWidthsScript() {
    return `JSON.stringify((() => {
    const choices = Array.from(document.querySelectorAll('#phoneDiagram [data-active-question] ~ .phone-choice-row .phone-choice'));
    return { widths: choices.map(el => el.getBoundingClientRect().width) };
  })())`;
}

function getMaskedDecisionStateScript() {
    return `JSON.stringify((() => {
    const active = document.querySelector('#phoneDiagram [data-active-question]');
    const pastQuestion = document.querySelector('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"]');
    const pastWrap = pastQuestion.closest('.phone-decision-past');
    return {
      activeId: active?.dataset.nodeId,
      separatorCount: document.querySelectorAll('#phoneDiagram .phone-separator').length,
      pastIsMasked: !!pastWrap,
      chosen: !!pastWrap.querySelector('[data-node-id="Q_CHOICE_THEM_DONE_SPEAKING_Y"].phone-choice-chosen'),
      declined: !!pastWrap.querySelector('[data-node-id="Q_CHOICE_THEM_DONE_SPEAKING_N"].phone-choice-declined'),
    };
  })())`;
}

async function assertStartSliceHasUnmaskedFirstQuestion() {
    // Step: a prior test's phone click can leave the path dirty; reset first.
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    // Step: the open decision at the start is the diagram's first question, unmasked, with no separator yet.
    const state = await executeExpression<string>(getStartSliceStateScript()).then(parseStartSliceState);
    assert.equal(state.activeId, 'Q_THEM_DONE_SPEAKING');
    assert.equal(state.separatorCount, 0);
    assert.equal(state.maskedCount, 0);
}

async function assertQuestionsAndBlocksFillThePhoneWidth() {
    // Step: every question spans the full phone viewport width; static blocks are inset by their 8px margin.
    const widths = await executeExpression<string>(getPhoneWidthsScript()).then(parsePhoneWidths);
    for (const width of widths.questionWidths)
        assert.ok(Math.abs(width - widths.paneWidth) < 1, JSON.stringify(widths));
    for (const width of widths.blockWidths)
        assert.ok(Math.abs(width - (widths.paneWidth - 16)) < 1, JSON.stringify(widths));
}

async function assertOpenQuestionChoicesSplitTheRowEvenly() {
    // Step: the open question's two choices split the row evenly, with a visible gap between them.
    const choiceWidths = await executeExpression<string>(getChoiceWidthsScript()).then(parseChoiceWidths);
    assert.equal(choiceWidths.widths.length, 2);
    assert.ok(Math.abs(choiceWidths.widths[0] - choiceWidths.widths[1]) < 1, JSON.stringify(choiceWidths));
}

async function assertPhoneViewShowsTheStartSlice() {
    await assertStartSliceHasUnmaskedFirstQuestion();
    await assertQuestionsAndBlocksFillThePhoneWidth();
    await assertOpenQuestionChoicesSplitTheRowEvenly();
}

async function assertClickingDecisionChoiceMasksItAndOpensNextDecision() {
    // Step: click the "Yes" answer under "are they done speaking".
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
    const state = await executeExpression<string>(getMaskedDecisionStateScript()).then(parseMaskedDecisionState);
    assert.equal(state.activeId, 'Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID');
    assert.equal(state.separatorCount, 1);
    assert.equal(state.pastIsMasked, true);
    assert.equal(state.chosen, true);
    assert.equal(state.declined, true);
}

async function assertResetReturnsToTheStartSlice() {
    // Step: press Reset.
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    const activeId = await executeExpression("document.querySelector('#phoneDiagram [data-active-question]')?.dataset.nodeId");
    assert.equal(activeId, 'Q_THEM_DONE_SPEAKING');
    assert.equal(await executeExpression("phonePath.length"), 0);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_phone_view_shows_the_start_slice", assertPhoneViewShowsTheStartSlice);
    test("test_clicking_a_decision_choice_masks_it_and_opens_the_next_decision", assertClickingDecisionChoiceMasksItAndOpensNextDecision);
    test("test_reset_returns_to_the_start_slice", assertResetReturnsToTheStartSlice);
}

if (import.meta.main) {
    main();
}
