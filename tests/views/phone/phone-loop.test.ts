import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

// registerBrowserHooks(import.meta.url);
// A load starts the phone path at the selected block, and these tests start with no path.
async function resetLoadedPhonePath() {
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

interface ListenState { listenCount: number; questionCount: number; hasActive: boolean }

function parseListenState(json: string): ListenState {
    return JSON.parse(json) as ListenState;
}

async function getListenState(): Promise<ListenState> {
    // const state = await executeExpression(`JSON.stringify((() => {
    const json = await executeExpression<string>(`JSON.stringify((() => {
    return {
      listenCount: document.querySelectorAll('#phoneDiagram [data-node-id="B_SELF_LISTEN"]').length,
      questionCount: document.querySelectorAll('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"]').length,
      hasActive: !!document.querySelector('#phoneDiagram [data-active-question]'),
    };
  })())`);
    // })())`).then(JSON.parse);
    return parseListenState(json);
}

async function test_assertDiagramLoopAppendsTheRepeatedNodesInsteadOfStopping() {
    // Step: "No" loops back to "Me: Listen"; the phone log should keep going, not end at the masked decision.
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_N\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
    const state = await getListenState();
    assert.equal(state.listenCount, 2);
    assert.equal(state.questionCount, 2);
    assert.equal(state.hasActive, true);
    // Step: reset so later tests start clean.
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function test_assertClickingAPhoneChoiceSelectsAndCentersTheNextDecisionWithoutMovingThePage() {
    // Step: phone choice selects and centers the view on the new decision without scrolling the page.
    await executeExpression("window.scrollTo(0, 5);");
    const pageBefore = await executeExpression("window.scrollY");
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
    const pageAfter = await executeExpression("window.scrollY");
    assert.equal(pageAfter, pageBefore);
    assert.equal(await executeExpression("selectedEditorNodeId"), 'Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID');
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function test_assertPhoneViewHandlesADiagramWithNoEdges() {
    // Step: replace the code with a diagram that has no edges, while phone view is on.
    await executeExpression(
        "codeBox.value = 'flowchart TD\\n  B_ONLY_ONE_BOX[Only one box]'; codeBox.dispatchEvent(new Event('input'))"
    );
    // await waitMilliseconds(500);
    await waitForExpression(`!!document.querySelector('#phoneDiagram [data-node-id="B_ONLY_ONE_BOX"]')`);
    // Step: no error is shown, and the single node still renders.
    const errorText = await executeExpression("document.getElementById('error').textContent");
    assert.equal(errorText, "");
    const hasNodeA = await executeExpression(
        "JSON.stringify(!!document.querySelector('#phoneDiagram [data-node-id=\"B_ONLY_ONE_BOX\"]'))"
    );
    assert.equal(hasNodeA, "true");
    // Step: restore the accountability diagram for any tests that follow.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

interface ChoiceWidths { widths: number[] }

function parseChoiceWidths(json: string): ChoiceWidths {
    return JSON.parse(json) as ChoiceWidths;
}

async function getPhoneChoiceWidths(): Promise<ChoiceWidths> {
    // const widths = await executeExpression(`JSON.stringify((() => {
    const json = await executeExpression<string>(`JSON.stringify((() => {
    const choices = Array.from(document.querySelectorAll('#phoneDiagram .phone-choice-row .phone-choice'));
    return { widths: choices.map(el => el.getBoundingClientRect().width) };
  })())`);
    // })())`).then(JSON.parse);
    return parseChoiceWidths(json);
}

async function test_assertPhoneChoiceWidthSplitsTheViewportByChoiceCount() {
    // Step: a fresh three-choice fixture, independent of the accountability diagram.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  Q_FIRST{"First?"}\n  Q_CHOICE_FIRST_A["A"]\n  Q_CHOICE_FIRST_B["B"]\n  Q_CHOICE_FIRST_C["C"]\n  Q_FIRST --> Q_CHOICE_FIRST_A\n  Q_FIRST --> Q_CHOICE_FIRST_B\n  Q_FIRST --> Q_CHOICE_FIRST_C');
    await waitForRender();
    const widths = await getPhoneChoiceWidths();
    assert.equal(widths.widths.length, 3);
    for (const width of widths.widths)
        assert.ok(Math.abs(width - widths.widths[0]) < 1, JSON.stringify(widths));
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

function main(): void {
    registerBrowserHooks(import.meta.url, resetLoadedPhonePath);
    test("test_diagram_loop_appends_the_repeated_nodes_instead_of_stopping", test_assertDiagramLoopAppendsTheRepeatedNodesInsteadOfStopping);
    test("test_clicking_a_phone_choice_selects_and_centers_the_next_decision_without_moving_the_page", test_assertClickingAPhoneChoiceSelectsAndCentersTheNextDecisionWithoutMovingThePage);
    test("test_phone_view_handles_a_diagram_with_no_edges", test_assertPhoneViewHandlesADiagramWithNoEdges);
    test("test_phone_choice_width_splits_the_viewport_by_choice_count", test_assertPhoneChoiceWidthSplitsTheViewportByChoiceCount);
}

if (import.meta.main) {
    main();
}
