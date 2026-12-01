// The side paths in the two phone views that show a part of a walk: Next decision and the choice preview.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_DECISIONS = [
    'Q_ONE{"One?"}',
    'Q_CHOICE_ONE_GO["Go"]',
    'Q_CHOICE_ONE_STOP["Stop"]',
    'Q_TWO{"Two?"}',
    'Q_CHOICE_TWO_YES["Yes"]',
    'Q_CHOICE_TWO_NO["No"]',
    "Q_ONE --> Q_CHOICE_ONE_GO --> B_X --> Q_TWO",
    "Q_ONE --> Q_CHOICE_ONE_STOP --> B_STOP",
    "B_SIDE --> B_X",
    "Q_TWO --> Q_CHOICE_TWO_YES --> B_YES",
    "Q_TWO --> Q_CHOICE_TWO_NO --> B_NO",
];
// The preview gives Q_MIDDLE, which has one choice, no row.
const ONE_CHOICE_DECISION_IN_THE_MIDDLE = [
    'Q_ONE{"One?"}',
    'Q_CHOICE_ONE_GO["Go"]',
    'Q_CHOICE_ONE_STOP["Stop"]',
    'Q_MIDDLE{"Middle?"}',
    'Q_CHOICE_MIDDLE_ON["On"]',
    "Q_ONE --> Q_CHOICE_ONE_GO --> Q_MIDDLE",
    "Q_ONE --> Q_CHOICE_ONE_STOP --> B_STOP",
    "Q_MIDDLE --> Q_CHOICE_MIDDLE_ON --> B_X",
    "B_SIDE --> B_X",
    // The preview opens the last decision of the chain.
    'Q_END{"End?"}',
    'Q_CHOICE_END_YES["Yes"]',
    'Q_CHOICE_END_NO["No"]',
    "B_X --> Q_END",
    "Q_END --> Q_CHOICE_END_YES --> B_YES",
    "Q_END --> Q_CHOICE_END_NO --> B_NO",
];

async function openDiagram(lines: string[]) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    // The editor needs one declaration line for each node.
    const undeclaredIds = [...new Set(lines.join("\n").match(/\b[BQ]_\w+/g))].filter((id) => !lines.some((line) => line.startsWith(`${id}[`) || line.startsWith(`${id}{`)));
    const declarations = undeclaredIds.map((id) => `${id}["${id}"]`);
    const text = ["flowchart TD", ...[...declarations, ...lines].map((line) => `  ${line}`), ""].join("\n");
    await executeExpression(`showOpenedFile('/tmp/phone-side-paths-focus.mmd', ${JSON.stringify(text)})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_X-\"]') !== null");
}

// The phone from top to bottom: each node name, each side button as its text, and each long line as "line".
function listPhoneItems() {
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id], #phoneDiagram [data-open-toggle], #phoneDiagram .phone-main-arrow')].map(el => el.dataset.nodeId ?? (el.dataset.openToggle ? el.textContent : 'line')))").then(JSON.parse);
}

test("test_the_next_decision_view_shows_the_long_line_and_the_side_button", async () => {
    await openDiagram(TWO_DECISIONS);
    await executeExpression("document.getElementById('nextDecisionBtn').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=Q_TWO]') !== null");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "(1)", "B_X", "Q_TWO", "Q_CHOICE_TWO_YES", "Q_CHOICE_TWO_NO"]);
});

test("test_a_side_button_opens_and_the_next_decision_view_stays", async () => {
    await openDiagram(TWO_DECISIONS);
    await executeExpression("document.getElementById('nextDecisionBtn').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-open-toggle]') !== null");
    await executeExpression("document.querySelector('#phoneDiagram [data-open-toggle]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "B_SIDE", "hide", "B_X", "Q_TWO", "Q_CHOICE_TWO_YES", "Q_CHOICE_TWO_NO"]);
});

test("test_the_preview_shows_the_long_line_when_a_decision_above_the_block_has_no_row", async () => {
    await openDiagram(ONE_CHOICE_DECISION_IN_THE_MIDDLE);
    await executeExpression("phonePreviewChoiceId = 'Q_CHOICE_ONE_GO'; render()");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "(1)", "B_X", "Q_END", "Q_CHOICE_END_YES", "Q_CHOICE_END_NO"]);
});
