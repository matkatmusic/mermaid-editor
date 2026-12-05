import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, getNodeIds } from "../../editor-helpers.ts";

function getLoneBlockDiagram(): string {
    // B_Lone and Q_LONE are in no arrow. The diagram has two start blocks, so the phone asks for one.
    return `flowchart TD
  B_Start["Start"]
  B_One["One"]
  B_Other["Other"]
  B_Last["Last"]
  B_Lone["Lone"]
  Q_LONE{"Lone?"}
  Q_CHOICE_LONE_Y["yes"]
  B_Start --> B_One
  B_Other --> B_Last`;
}

function getOneStartDiagram(): string {
    return `flowchart TD
  B_Start["Start"]
  B_One["One"]
  B_Lone["Lone"]
  B_Start --> B_One`;
}

function getNoArrowDiagram(): string {
    return `flowchart TD
  B_One["One"]
  B_Two["Two"]`;
}

async function loadSource(name: string, source: string) {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`, { method: "PUT", body: source });
    async function loadNamedDiagram() {
        await executeExpression(`loadDiagram('${name}')`);
    }
    await executeAndWaitForRender(loadNamedDiagram);
    await executeExpression("window.pageErrors = []; window.addEventListener('error', (event) => window.pageErrors.push(event.message))");
}

async function dispatchClickAndReadPhone(id: string) {
    async function dispatchBlockClick() {
        await dispatchNodeClick(id);
    }
    await executeAndWaitForRender(dispatchBlockClick, 2000);
    return getNodeIds();
}

async function test_assertClickOnABlockWithNoArrowsShowsThatBlockAloneInThePhone() {
    await loadSource("lone-block.mmd", getLoneBlockDiagram());
    assert.deepEqual(await dispatchClickAndReadPhone("B_Lone"), ["B_Lone"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
}

async function test_assertClickOnADecisionWithNoArrowsShowsThatDecisionAloneInThePhone() {
    await loadSource("lone-block.mmd", getLoneBlockDiagram());
    assert.deepEqual(await dispatchClickAndReadPhone("Q_LONE"), ["Q_LONE"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
}

async function test_assertClickOnAChoiceWithNoIncomingArrowShowsThatChoiceAloneInThePhone() {
    await loadSource("lone-block.mmd", getLoneBlockDiagram());
    assert.deepEqual(await dispatchClickAndReadPhone("Q_CHOICE_LONE_Y"),["Q_CHOICE_LONE_Y"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
}

async function test_assertClickOnAConnectedBlockAfterALoneBlockShowsItsPathAgain() {
    await loadSource("lone-block.mmd", getLoneBlockDiagram());
    await dispatchClickAndReadPhone("B_Lone");
    assert.deepEqual(await dispatchClickAndReadPhone("B_Last"), ["B_Last", "B_Other"]);
}

async function test_assertResetAfterALoneBlockClickShowsTheOneStartPathAgain() {
    await loadSource("one-start.mmd", getOneStartDiagram());
    await dispatchClickAndReadPhone("B_Lone");
    async function triggerResetClick() {
        await executeExpression("document.querySelector('#phoneDiagram [data-reset-decisions]:not([disabled])').click()");
    }
    await executeAndWaitForRender(triggerResetClick, 2000);
    assert.deepEqual(await getNodeIds(), ["B_One", "B_Start"]);
}

async function test_assertClickOnABlockInADiagramWithNoArrowsGivesNoPageError() {
    await loadSource("no-arrows.mmd", getNoArrowDiagram());
    assert.deepEqual(await dispatchClickAndReadPhone("B_Two"), ["B_One", "B_Two"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_click_on_a_block_with_no_arrows_shows_that_block_alone_in_the_phone", test_assertClickOnABlockWithNoArrowsShowsThatBlockAloneInThePhone);
    test("test_click_on_a_decision_with_no_arrows_shows_that_decision_alone_in_the_phone", test_assertClickOnADecisionWithNoArrowsShowsThatDecisionAloneInThePhone);
    test("test_click_on_a_choice_with_no_incoming_arrow_shows_that_choice_alone_in_the_phone", test_assertClickOnAChoiceWithNoIncomingArrowShowsThatChoiceAloneInThePhone);
    test("test_click_on_a_connected_block_after_a_lone_block_shows_its_path_again", test_assertClickOnAConnectedBlockAfterALoneBlockShowsItsPathAgain);
    test("test_reset_after_a_lone_block_click_shows_the_one_start_path_again", test_assertResetAfterALoneBlockClickShowsTheOneStartPathAgain);
    test("test_click_on_a_block_in_a_diagram_with_no_arrows_gives_no_page_error", test_assertClickOnABlockInADiagramWithNoArrowsGivesNoPageError);
}

if (import.meta.main) {
    main();
}
