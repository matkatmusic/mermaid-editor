import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, getNodeIds } from "../../editor-helpers.ts";

// B_Lone and Q_LONE are in no arrow. The diagram has two start blocks, so the phone first asks for one.
const LONE_BLOCK_DIAGRAM = `flowchart TD
  B_Start["Start"]
  B_One["One"]
  B_Other["Other"]
  B_Last["Last"]
  B_Lone["Lone"]
  Q_LONE{"Lone?"}
  Q_CHOICE_LONE_Y["yes"]
  B_Start --> B_One
  B_Other --> B_Last`;
const ONE_START_DIAGRAM = `flowchart TD
  B_Start["Start"]
  B_One["One"]
  B_Lone["Lone"]
  B_Start --> B_One`;
const NO_ARROW_DIAGRAM = `flowchart TD
  B_One["One"]
  B_Two["Two"]`;

registerBrowserHooks(import.meta.url);

async function loadSource(name: string, source: string) {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`, { method: "PUT", body: source });
    await executeAndWaitForRender(() => executeExpression(`loadDiagram('${name}')`));
    await executeExpression("window.pageErrors = []; window.addEventListener('error', (event) => window.pageErrors.push(event.message))");
}

async function clickBlockAndReadPhone(id: string) {
    await executeAndWaitForRender(() => dispatchNodeClick(id), 2000);
    return getNodeIds();
}

test("test_click_on_a_block_with_no_arrows_shows_that_block_alone_in_the_phone", async () => {
    await loadSource("lone-block.mmd", LONE_BLOCK_DIAGRAM);
    assert.deepEqual(await clickBlockAndReadPhone("B_Lone"), ["B_Lone"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
});

test("test_click_on_a_decision_with_no_arrows_shows_that_decision_alone_in_the_phone", async () => {
    await loadSource("lone-block.mmd", LONE_BLOCK_DIAGRAM);
    assert.deepEqual(await clickBlockAndReadPhone("Q_LONE"), ["Q_LONE"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
});

test("test_click_on_a_choice_with_no_incoming_arrow_shows_that_choice_alone_in_the_phone", async () => {
    await loadSource("lone-block.mmd", LONE_BLOCK_DIAGRAM);
    assert.deepEqual(await clickBlockAndReadPhone("Q_CHOICE_LONE_Y"), ["Q_CHOICE_LONE_Y"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
});

test("test_click_on_a_connected_block_after_a_lone_block_shows_its_path_again", async () => {
    await loadSource("lone-block.mmd", LONE_BLOCK_DIAGRAM);
    await clickBlockAndReadPhone("B_Lone");
    assert.deepEqual(await clickBlockAndReadPhone("B_Last"), ["B_Last", "B_Other"]);
});

test("test_reset_after_a_lone_block_click_shows_the_one_start_path_again", async () => {
    await loadSource("one-start.mmd", ONE_START_DIAGRAM);
    await clickBlockAndReadPhone("B_Lone");
    await executeAndWaitForRender(() => executeExpression("document.querySelector('#phoneDiagram [data-reset-decisions]:not([disabled])').click()"), 2000);
    assert.deepEqual(await getNodeIds(), ["B_One", "B_Start"]);
});

test("test_click_on_a_block_in_a_diagram_with_no_arrows_gives_no_page_error", async () => {
    await loadSource("no-arrows.mmd", NO_ARROW_DIAGRAM);
    assert.deepEqual(await clickBlockAndReadPhone("B_Two"), ["B_One", "B_Two"]);
    assert.deepEqual(await executeExpression("window.pageErrors"), []);
});
