import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

interface FirstPhoneState { firstMasked: boolean; activeId?: string; separatorCount: number }
interface SecondPhoneState { firstMasked: boolean; secondMasked: boolean; separatorCount: number; phonePath: string[]; currentBottomQ?: string }

function getPathDiagramSource(): string {
    return 'flowchart TD\n  B_ROOT["Root"]\n  Q_FIRST{"First?"}\n  Q_CHOICE_FIRST_Y["Yes"]\n  Q_CHOICE_FIRST_N["No"]\n  B_ONE["One"]\n  B_TWO["Two"]\n  Q_NEXT{"Next?"}\n  Q_CHOICE_NEXT_Y["Yes"]\n  Q_CHOICE_NEXT_N["No"]\n  B_ROOT --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_Y --> B_ONE --> B_TWO --> Q_NEXT\n  Q_FIRST --> Q_CHOICE_FIRST_N\n  Q_NEXT --> Q_CHOICE_NEXT_Y\n  Q_NEXT --> Q_CHOICE_NEXT_N';
}

function getPhoneNodeIdsAfterBTwoClick(): string[] {
    return ['Q_FIRST', 'Q_CHOICE_FIRST_Y', 'B_ONE', 'B_TWO', 'Q_NEXT', 'Q_CHOICE_NEXT_Y', 'Q_CHOICE_NEXT_N'];
}

async function readPhonePath(): Promise<string[]> {
    const phonePathJson = await executeExpression<string>('JSON.stringify(phonePath)');
    return JSON.parse(phonePathJson) as string[];
}

async function assertPhoneShowsNodeId(nodeId: string) {
    assert.equal(await executeExpression(`!!document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]')`), true, nodeId);
}

async function assertClickOnBTwoShowsItsPath() {
    await dispatchNodeClick('B_TWO');
    await waitForRender();
    assert.equal(await executeExpression('phonePreviewChoiceId'), null);
    assert.equal(await executeExpression('phoneFocusNodeId'), null);
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_FIRST_Y']);
    for (const nodeId of getPhoneNodeIdsAfterBTwoClick())
        await assertPhoneShowsNodeId(nodeId);
    assert.equal(await executeExpression("currentBottomQ"), 'Q_NEXT');
}

async function assertChoiceJoinsThePathAsTheChosenAnswer() {
    await dispatchNodeClick('Q_CHOICE_FIRST_N');
    await waitForRender();
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_FIRST_N']);
}

async function assertStartNodeAloneGivesAnEmptyPath() {
    await dispatchNodeClick('B_ROOT');
    await waitForRender();
    assert.equal(await executeExpression('phonePath.length'), 0);
}

async function assertDecisionIsTheOpenDecisionAtTheEndOfItsPath() {
    await dispatchNodeClick('Q_NEXT');
    await waitForRender();
    assert.deepEqual(await readPhonePath(), ['Q_CHOICE_FIRST_Y']);
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), 'Q_NEXT');
}

async function assertMainViewClickShowsThePathToTheClickedNode() {
    await resetEditorFixture();
    await setEditorSource(getPathDiagramSource());
    await assertClickOnBTwoShowsItsPath();
    await assertChoiceJoinsThePathAsTheChosenAnswer();
    await assertStartNodeAloneGivesAnEmptyPath();
    await assertDecisionIsTheOpenDecisionAtTheEndOfItsPath();
}

function getFirstPhoneStateExpression(): string {
    return `JSON.stringify((() => {
    return {
      firstMasked: !!document.querySelector('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"]').closest('.phone-decision-past'),
      activeId: document.querySelector('#phoneDiagram [data-active-question]')?.dataset.nodeId,
      separatorCount: document.querySelectorAll('#phoneDiagram .phone-separator').length,
    };
  })())`;
}

function getSecondPhoneStateExpression(): string {
    return `JSON.stringify((() => {
    return {
      firstMasked: !!document.querySelector('#phoneDiagram [data-node-id="Q_THEM_DONE_SPEAKING"]').closest('.phone-decision-past'),
      secondMasked: !!document.querySelector('#phoneDiagram [data-node-id="Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID"]').closest('.phone-decision-past'),
      separatorCount: document.querySelectorAll('#phoneDiagram .phone-separator').length,
      phonePath: phonePath.slice(),
      currentBottomQ,
    };
  })())`;
}

async function dispatchPhoneChoiceClick(choiceId: string) {
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="${choiceId}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
}

async function waitForPhoneDecisionToBeMasked(nodeId: string) {
    // no scroll wait: the test asserts nothing about the scroll position
    await waitForExpression(`!!document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]')?.closest('.phone-decision-past')`);
}

async function assertFirstChoiceMasksTheFirstDecision() {
    await dispatchPhoneChoiceClick('Q_CHOICE_THEM_DONE_SPEAKING_Y');
    await waitForPhoneDecisionToBeMasked('Q_THEM_DONE_SPEAKING');
    const firstStateJson = await executeExpression<string>(getFirstPhoneStateExpression());
    const firstState = JSON.parse(firstStateJson) as FirstPhoneState;
    assert.equal(firstState.firstMasked, true);
    assert.equal(firstState.activeId, 'Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID');
    assert.equal(firstState.separatorCount, 1);
}

async function assertSecondChoiceKeepsBothDecisionsMasked() {
    await dispatchPhoneChoiceClick('Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N');
    await waitForPhoneDecisionToBeMasked('Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID');
    const secondStateJson = await executeExpression<string>(getSecondPhoneStateExpression());
    const secondState = JSON.parse(secondStateJson) as SecondPhoneState;
    assert.deepEqual(secondState.phonePath, ['Q_CHOICE_THEM_DONE_SPEAKING_Y', 'Q_CHOICE_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID_N']);
    assert.equal(secondState.currentBottomQ, 'Q_CLARIFY_ISSUE_COUNT');
    assert.equal(secondState.firstMasked, true);
    assert.equal(secondState.secondMasked, true);
    assert.equal(secondState.separatorCount, 1);
}

async function assertPreviousSelectionsStayMaskedThroughEachPhoneChoice() {
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await assertFirstChoiceMasksTheFirstDecision();
    await assertSecondChoiceKeepsBothDecisionsMasked();
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_main_view_click_shows_the_path_to_the_clicked_node_in_the_phone', assertMainViewClickShowsThePathToTheClickedNode);
    test('test_previous_selections_stay_masked_through_each_phone_choice', assertPreviousSelectionsStayMaskedThroughEachPhoneChoice);
}

if (import.meta.main) {
    main();
}
