import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getStartPrompt, getTwoStartNodesText, dispatchPhoneNodeClick, listPhoneNodeIds, openDiagramText } from "./phoneClickPathHelpers.ts";

function filterBlockAndQuestionIds(nodeIds: string[]): string[] {
    const shownNodeIds: string[] = [];
    for (const id of nodeIds) {
        const isBlock = id.startsWith("B_");
        const isQuestion = id.startsWith("Q_");
        const isChoice = id.startsWith("Q_CHOICE");
        const isQuestionNotChoice = isQuestion && !isChoice;
        const isShown = isBlock || isQuestionNotChoice;
        if (isShown) {
            shownNodeIds.push(id);
        }
    }
    return shownNodeIds;
}

async function test_assertClickingABlockShowsPathAndNextDecision(): Promise<void> {
    // Scenario: click a block after the Yes choice; the phone shows the path, then the next open decision.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("B_USE_GIVEN_JSONLS");
    // assert.deepEqual(await executeExpression("JSON.stringify(phonePath)").then(JSON.parse), ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    // assert.deepEqual(await executeExpression<string>("JSON.stringify(phonePath)").then(JSON.parse), ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    const phonePathJson = await executeExpression<string>("JSON.stringify(phonePath)");
    assert.deepEqual(JSON.parse(phonePathJson) as string[], ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    const nodeIds = await listPhoneNodeIds();
    assert.deepEqual(filterBlockAndQuestionIds(nodeIds), ["B_LAUNCH", "Q_JSONLS_GIVEN", "B_USE_GIVEN_JSONLS", "Q_SNAPSHOTS_GIVEN"]);
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), "Q_SNAPSHOTS_GIVEN");
}

async function test_assertClickingAChoiceShowsItAsChosen(): Promise<void> {
    // Scenario: click the Yes choice of Q_JSONLS_GIVEN; the phone shows that choice as chosen.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("Q_CHOICE_JSONLS_GIVEN_YES");
    // assert.deepEqual(await executeExpression("JSON.stringify(phonePath)").then(JSON.parse), ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    // assert.deepEqual(await executeExpression<string>("JSON.stringify(phonePath)").then(JSON.parse), ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    const phonePathJson = await executeExpression<string>("JSON.stringify(phonePath)");
    assert.deepEqual(JSON.parse(phonePathJson) as string[], ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram .phone-choice-chosen').dataset.nodeId"), "Q_CHOICE_JSONLS_GIVEN_YES");
}

async function test_assertClickingAQuestionMakesItTheOpenDecision(): Promise<void> {
    // Scenario: click Q_SNAPSHOTS_GIVEN; the phone shows the path to it and the question is open.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("Q_SNAPSHOTS_GIVEN");
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), "Q_SNAPSHOTS_GIVEN");
    assert.ok((await listPhoneNodeIds()).includes("B_LAUNCH"));
}

async function test_assertClickedNodeGetsSelectedBorder(): Promise<void> {
    // Scenario: the clicked block carries the phone-clicked class, so the user sees what was clicked.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("B_USE_GIVEN_JSONLS");
    // assert.deepEqual(await executeExpression("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-clicked')].map(el => el.dataset.nodeId))").then(JSON.parse), ["B_USE_GIVEN_JSONLS"]);
    // assert.deepEqual(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-clicked')].map(el => el.dataset.nodeId))").then(JSON.parse), ["B_USE_GIVEN_JSONLS"]);
    const clickedNodeIdsJson = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-clicked')].map(el => el.dataset.nodeId))");
    assert.deepEqual(JSON.parse(clickedNodeIdsJson) as string[], ["B_USE_GIVEN_JSONLS"]);
}

async function test_assertResetDecisionsReturnsPhoneToStartPrompt(): Promise<void> {
    // Scenario: click a node, then press Reset decisions in the phone; the prompt returns.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("B_USE_GIVEN_JSONLS");
    await executeExpression("document.querySelector('#phoneDiagram button[data-reset-decisions]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    // await waitMilliseconds(500);
    await waitForExpression("document.getElementById('phoneStartPrompt') !== null");
    // The screen now also holds the greyed top bar.
    // assert.equal(await readPhoneText(), START_PROMPT);
    assert.equal(await executeExpression("document.getElementById('phoneStartPrompt').textContent"), getStartPrompt());
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_clicking_a_block_shows_the_path_to_it_and_keeps_walking_to_the_next_decision", test_assertClickingABlockShowsPathAndNextDecision);
    test("test_clicking_a_choice_shows_it_as_the_chosen_answer", test_assertClickingAChoiceShowsItAsChosen);
    test("test_clicking_a_question_makes_it_the_open_decision", test_assertClickingAQuestionMakesItTheOpenDecision);
    test("test_the_clicked_node_gets_a_selected_border_in_the_phone", test_assertClickedNodeGetsSelectedBorder);
    test("test_reset_decisions_returns_the_phone_to_the_start_prompt", test_assertResetDecisionsReturnsPhoneToStartPrompt);
}

if (import.meta.main) {
    main();
}
