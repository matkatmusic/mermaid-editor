import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getOneStartNodeText, getStartPrompt, getTwoStartNodesText, dispatchPhoneNodeClick, listPhoneNodeIds, openDiagramText, readPhoneText } from "./phoneClickPathHelpers.ts";

// test("test_phone_shows_start_prompt_when_the_diagram_has_two_start_nodes_and_nothing_was_clicked", async () => {
//   // Scenario: two start nodes and no phone path; the phone shows the greyed top bar and the prompt, with no nodes.
//   await openDiagramText(TWO_START_NODES);
//   // The screen now also holds the greyed top bar.
//   // assert.equal(await readPhoneText(), START_PROMPT);
//   assert.equal(await executeExpression("document.getElementById('phoneStartPrompt').textContent"), START_PROMPT);
//   assert.equal(await executeExpression("document.querySelectorAll('#phoneTopBar button:disabled').length"), 3);
//   assert.deepEqual(await listPhoneNodeIds(), []);
// });

async function test_assertFileOpenShowsFirstStartNodeAndNoPrompt(): Promise<void> {
    // Scenario: the file saves the first start node as its selected block; the load starts the phone walk there.
    await openDiagramText(getTwoStartNodesText());
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]') !== null");
    assert.equal((await listPhoneNodeIds())[0], "Q_INSIDE_REPO_AT_START");
    assert.ok(!(await readPhoneText()).includes(getStartPrompt()));
}

async function test_assertOneStartNodeShowsNoStartPrompt(): Promise<void> {
    // Scenario: one start node; the phone starts there as before.
    await openDiagramText(getOneStartNodeText());
    assert.ok((await listPhoneNodeIds()).includes("B_ONLY_START"));
    assert.ok(!(await readPhoneText()).includes(getStartPrompt()));
}

async function test_assertResetStaysDisabledAfterClickOnOnlyStartBlock(): Promise<void> {
    // Scenario: one start node; choosing it by a main-view click leaves nothing visible to reset.
    await openDiagramText(getOneStartNodeText());
    await dispatchPhoneNodeClick("B_ONLY_START");
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-reset-decisions]').disabled"), true);
}

async function test_assertClickOnSecondStartNodeStartsWalkThere(): Promise<void> {
    // Scenario: click the second start node B_LAUNCH; the walk starts there and the next decision is open.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("B_LAUNCH");
    assert.deepEqual(await listPhoneNodeIds(), ["B_LAUNCH", "Q_JSONLS_GIVEN", "Q_CHOICE_JSONLS_GIVEN_YES", "Q_CHOICE_JSONLS_GIVEN_NO"]);
    assert.ok(!(await readPhoneText()).includes(getStartPrompt()));
}

async function test_assertResetIsEnabledAfterStartBlockChosenAndBringsBackStartPrompt(): Promise<void> {
    // Scenario: choose start node B_LAUNCH, then reset; the start prompt returns and reset is disabled again.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("B_LAUNCH");
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-reset-decisions]').disabled"), false);
    await executeExpression("document.querySelector('#phoneTopBar [data-reset-decisions]').click()");
    // await waitMilliseconds(800);
    await waitForExpression("document.getElementById('phoneStartPrompt') !== null");
    assert.equal(await executeExpression("document.getElementById('phoneStartPrompt').textContent"), getStartPrompt());
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-reset-decisions]').disabled"), true);
}

async function test_assertClickOnFirstStartNodeStartsWalkThere(): Promise<void> {
    // Scenario: click the first start node Q_INSIDE_REPO_AT_START; the walk starts there, not at B_LAUNCH.
    await openDiagramText(getTwoStartNodesText());
    await dispatchPhoneNodeClick("Q_INSIDE_REPO_AT_START");
    const nodeIds = await listPhoneNodeIds();
    assert.equal(nodeIds[0], "Q_INSIDE_REPO_AT_START");
    assert.ok(!nodeIds.includes("B_LAUNCH"));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_phone_shows_the_first_start_node_and_no_prompt_when_a_file_opens", test_assertFileOpenShowsFirstStartNodeAndNoPrompt);
    test("test_phone_shows_no_start_prompt_when_the_diagram_has_one_start_node", test_assertOneStartNodeShowsNoStartPrompt);
    test("test_phone_reset_stays_disabled_after_a_click_on_the_only_start_block", test_assertResetStaysDisabledAfterClickOnOnlyStartBlock);
    test("test_clicking_a_start_node_starts_the_phone_walk_at_that_node", test_assertClickOnSecondStartNodeStartsWalkThere);
    test("test_phone_reset_is_enabled_after_a_start_block_is_chosen_and_brings_back_the_start_prompt", test_assertResetIsEnabledAfterStartBlockChosenAndBringsBackStartPrompt);
    test("test_clicking_the_first_start_node_starts_the_phone_walk_at_that_node", test_assertClickOnFirstStartNodeStartsWalkThere);
}

if (import.meta.main) {
    main();
}
