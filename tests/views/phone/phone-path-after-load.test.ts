import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

function getPhoneRules(): string {
    return readFileSync(join(import.meta.dirname, "..", "..", "puzzle-solver-rules-phone.fixture.mmd"), "utf8");
}

function getTwoStartNodes(): string {
    return [
        "flowchart TD",
        '  B_FIRST["First"]',
        '  B_SECOND["Second"]',
        '  B_END["End"]',
        "  B_FIRST --> B_END",
        "  B_SECOND --> B_END",
    ].join("\n");
}

async function openFileText(text: string) {
    await resetEditorFixture();
    await executeExpression(`renderOpenedFile('/tmp/phone-path-after-load.mmd', ${JSON.stringify(text)})`);
}

function waitForFirstPhoneNode(nodeId: string) {
    return waitForExpression(`document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === '${nodeId}'`);
}

function isStartPromptShown() {
    return executeExpression<boolean>("document.getElementById('phoneStartPrompt') !== null");
}

async function test_assertLoadWithNoSavedBlockShowsFirstStartingBlock(): Promise<void> {
    // Scenario: two start blocks and no saved block; the phone starts at the first one and shows no prompt.
    await openFileText(getTwoStartNodes());
    await waitForFirstPhoneNode("B_FIRST");
    assert.equal(await isStartPromptShown(), false);
}

async function test_assertLoadOfNamedDiagramShowsFirstStartingBlock(): Promise<void> {
    // Scenario: the same diagram opens by name from the server; the phone starts at the first start block.
    await resetEditorFixture();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getTwoStartNodes() });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await waitForFirstPhoneNode("B_FIRST");
    assert.equal(await isStartPromptShown(), false);
}

async function test_assertLoadWithSavedBlockBelowDecisionShowsClickPath(): Promise<void> {
    // Scenario: saved block below one choice; the phone path holds that choice and the next decision is open.
    const text = getPhoneRules().replace('"lastSelectedNodeId":"Q_INSIDE_REPO_AT_START"', '"lastSelectedNodeId":"B_USE_GIVEN_JSONLS"');
    await openFileText(text);
    assert.deepEqual(JSON.parse(await executeExpression<string>("JSON.stringify(phonePath)")), ["Q_CHOICE_JSONLS_GIVEN_YES"]);
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), "Q_SNAPSHOTS_GIVEN");
}

async function test_assertLoadWithSavedBlockShowsThatBlock(): Promise<void> {
    // Scenario: the saved selected block is the second start block; the phone starts there.
    const trailer = '\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"lastSelectedNodeId":"B_SECOND"}\n%%%%====';
    await openFileText(getTwoStartNodes() + trailer);
    await waitForFirstPhoneNode("B_SECOND");
    assert.equal(await isStartPromptShown(), false);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_load_with_no_saved_block_shows_the_first_starting_block_in_the_phone", test_assertLoadWithNoSavedBlockShowsFirstStartingBlock);
    test("test_a_load_of_a_named_diagram_shows_the_first_starting_block_in_the_phone", test_assertLoadOfNamedDiagramShowsFirstStartingBlock);
    test("test_a_load_with_a_saved_block_below_a_decision_shows_the_path_a_click_shows", test_assertLoadWithSavedBlockBelowDecisionShowsClickPath);
    test("test_a_load_with_a_saved_block_shows_that_block_in_the_phone", test_assertLoadWithSavedBlockShowsThatBlock);
}

if (import.meta.main) {
    main();
}
