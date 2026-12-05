import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { dispatchNodeClick } from "../../editor-helpers.ts";

// A load starts the phone path at the selected block, and these tests start with no path.
async function resetLoadedPhonePath() {
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function dispatchPhoneElementClick(selector: string) {
    await executeExpression(`document.querySelector(${JSON.stringify(selector)}).dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    await waitForRender();
}

async function dispatchPhoneChoiceClick(choiceId: string) {
    await dispatchPhoneElementClick(`#phoneDiagram [data-choose="${choiceId}"]`);
}

async function readPhonePath(): Promise<string[]> {
    return executeExpression("phonePath.slice()");
}

function getMaskedDecisionsStateExpression(): string {
    return `JSON.stringify((() => {
    return {
      maskedCount: document.querySelectorAll('#phoneDiagram .phone-decision-past').length,
      separatorCount: document.querySelectorAll('#phoneDiagram .phone-separator').length,
      activeId: document.querySelector('#phoneDiagram [data-active-question]')?.dataset.nodeId,
    };
  })())`;
}

function getNoAnswerStateExpression(): string {
    return `JSON.stringify((() => {
    const pastWrap = document.querySelector('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"]').closest('.phone-decision-past');
    return {
      pastIsMasked: !!pastWrap,
      chosenIsNo: !!pastWrap.querySelector('[data-node-id="Q_CHOICE_THEM_DONE_SPEAKING_N"].phone-choice-chosen'),
      declinedIsYes: !!pastWrap.querySelector('[data-node-id="Q_CHOICE_THEM_DONE_SPEAKING_Y"].phone-choice-declined'),
    };
  })())`;
}

async function assertClickingADeclinedOptionRevertsToThatBranch() {
    // Step: answer two decisions in a row.
    await dispatchPhoneChoiceClick("Q_CHOICE_THEM_DONE_SPEAKING_Y");
    await dispatchPhoneChoiceClick("Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N");
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_THEM_DONE_SPEAKING_Y', 'Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N']);
    // Step: scroll up and click the declined "No" on the first decision instead.
    await dispatchPhoneElementClick('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"] ~ .phone-choice-row [data-node-id="Q_CHOICE_THEM_DONE_SPEAKING_N"]');
    // Step: the path now holds only the reverted branch; the second decision is cleared, not just undone.
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_THEM_DONE_SPEAKING_N']);
    const chosenAfterRevert = await executeExpression(
        "document.querySelector('#phoneDiagram [data-node-id=\"Q_CHOICE_THEM_DONE_SPEAKING_N\"]').classList.contains('phone-choice-chosen')"
    );
    assert.equal(chosenAfterRevert, true);
    // Step: reset for later tests.
    await resetLoadedPhonePath();
}

async function assertUndoDecisionPopsTheLastAnswerAndGreysOutWithNoAnswers() {
    // Obsolete: the undo button now stays on screen, disabled.
    // assert.equal(await executeExpression("!!document.querySelector('#phoneDiagram [data-undo]')"), false);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-undo]').disabled"), true);
    await dispatchPhoneChoiceClick("Q_CHOICE_THEM_DONE_SPEAKING_Y");
    assert.equal(await executeExpression("!!document.querySelector('#phoneTopBar [data-undo]')"), true);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-undo]').disabled"), false);
    await dispatchPhoneElementClick("#phoneDiagram [data-undo]");
    assert.deepEqual(await readPhonePath(), []);
    // Obsolete: the undo button now stays on screen, disabled.
    // assert.equal(await executeExpression("!!document.querySelector('#phoneDiagram [data-undo]')"), false);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-undo]').disabled"), true);
}

async function assertPhoneResetDecisionsClearsEveryAnswer() {
    await dispatchPhoneChoiceClick("Q_CHOICE_THEM_DONE_SPEAKING_Y");
    await dispatchPhoneChoiceClick("Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N");
    await dispatchPhoneElementClick("#phoneTopBar [data-reset-decisions]");
    assert.deepEqual(await readPhonePath(), []);
    // Obsolete: the top bar now stays on screen with all buttons disabled.
    // assert.equal(await executeExpression("!!document.querySelector('#phoneTopBar')"), false);
    // Obsolete: Write path stays enabled while the phone shows a block.
    // assert.equal(await executeExpression("document.querySelectorAll('#phoneTopBar button:disabled').length"), 3);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-undo]').disabled"), true);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-reset-decisions]').disabled"), true);
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').disabled"), false);
}

async function assertAnsweringAMainViewFocusedDecisionRebuildsThePhonePathToIt() {
    // Scenario: before the fix, this answer was appended off-path and the phone stuck at the first decision.
    await dispatchNodeClick("Q_CLARIFY_ISSUE_COUNT");
    await waitForRender();
    await dispatchPhoneChoiceClick("Q_CHOICE_CLARIFY_ISSUE_COUNT_MULTIPLE");
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_THEM_DONE_SPEAKING_Y', 'Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N', 'Q_CHOICE_CLARIFY_ISSUE_COUNT_MULTIPLE']);
    const chosen = await executeExpression("document.querySelector('#phoneDiagram [data-node-id=\"Q_CHOICE_CLARIFY_ISSUE_COUNT_MULTIPLE\"]').classList.contains('phone-choice-chosen')");
    assert.equal(chosen, true);
    await resetLoadedPhonePath();
}

async function assertMultiplePastDecisionsAreAllMaskedWhileScrolling() {
    await dispatchPhoneChoiceClick("Q_CHOICE_THEM_DONE_SPEAKING_Y");
    await dispatchPhoneChoiceClick("Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_Y");
    // Step: both answered decisions are masked; exactly one separator sits right before the open decision.
    const stateJson = await executeExpression<string>(getMaskedDecisionsStateExpression());
    const state = JSON.parse(stateJson) as { maskedCount: number; separatorCount: number; activeId?: string };
    assert.equal(state.maskedCount, 2);
    assert.equal(state.separatorCount, 1);
    assert.ok(state.activeId);
    await resetLoadedPhonePath();
}

async function assertClickingTheNoAnswerMasksTheDecisionWithBothOptionsVisible() {
    // Step: click the "No" answer under "are they done speaking" (this diagram loops "No" back to re-listen).
    await dispatchPhoneChoiceClick("Q_CHOICE_THEM_DONE_SPEAKING_N");
    const stateJson = await executeExpression<string>(getNoAnswerStateExpression());
    const state = JSON.parse(stateJson) as { pastIsMasked: boolean; chosenIsNo: boolean; declinedIsYes: boolean };
    assert.equal(state.pastIsMasked, true);
    assert.equal(state.chosenIsNo, true);
    assert.equal(state.declinedIsYes, true);
    // Step: reset so later tests start clean.
    await resetLoadedPhonePath();
}

function registerPhoneHistoryTests() {
    registerBrowserHooks(import.meta.url, resetLoadedPhonePath);
    test("test_clicking_a_declined_option_reverts_to_that_branch", assertClickingADeclinedOptionRevertsToThatBranch);
    // Obsolete name: the top bar is now greyed out, not hidden.
    // test("test_undo_decision_pops_the_last_answer_and_hides_with_no_answers", async () => {
    test("test_undo_decision_pops_the_last_answer_and_greys_out_with_no_answers", assertUndoDecisionPopsTheLastAnswerAndGreysOutWithNoAnswers);
    test("test_phone_reset_decisions_clears_every_answer", assertPhoneResetDecisionsClearsEveryAnswer);
    test("test_answering_a_main_view_focused_decision_rebuilds_the_phone_path_to_it", assertAnsweringAMainViewFocusedDecisionRebuildsThePhonePathToIt);
    test("test_multiple_past_decisions_are_all_masked_while_scrolling", assertMultiplePastDecisionsAreAllMaskedWhileScrolling);
    test("test_clicking_the_no_answer_masks_the_decision_with_both_options_visible", assertClickingTheNoAnswerMasksTheDecisionWithBothOptionsVisible);
}

describe("phone history", registerPhoneHistoryTests);
