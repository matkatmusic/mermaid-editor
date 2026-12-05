import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function readPuzzleSolverRules(): string {
    return readFileSync(join(import.meta.dirname, "..", "..", "puzzle-solver-rules-phone.fixture.mmd"), "utf8");
}

async function listPhoneNodeIds(): Promise<string[]> {
    // return executeExpression("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
}

async function listPhoneChoiceButtonIds(): Promise<string[]> {
    // return executeExpression("JSON.stringify([...document.querySelectorAll('#phoneDiagram button[data-choose]')].map(button => button.dataset.choose))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram button[data-choose]')].map(button => button.dataset.choose))").then(JSON.parse);
}

async function openPuzzleSolverRulesWithErrorCapture() {
    await resetEditorFixture();
    await executeExpression("window.capturedErrors = []; window.addEventListener('error', (event) => window.capturedErrors.push(String(event.message))); window.addEventListener('unhandledrejection', (event) => window.capturedErrors.push('rejection: ' + String(event.reason && event.reason.message || event.reason)));");
    await executeExpression(`renderOpenedFile('/tmp/puzzle-solver-rules.mmd', ${JSON.stringify(readPuzzleSolverRules())})`);
}

function dispatchChoiceButtonClick(buttonId: string) {
    return executeExpression(`document.querySelector('#phoneDiagram button[data-choose="${buttonId}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
}

async function assertNoPhoneErrorsAndPathIs(expectedPath: string[]) {
    // The fake file path /tmp/... is not the server's opened file, so its autosave error ("No file opened") is expected and ignored.
    const phoneErrors: string[] = await executeExpression<string>("JSON.stringify(window.capturedErrors.filter(message => !message.includes('No file opened')))").then(JSON.parse);
    assert.deepEqual(phoneErrors, []);
    const phonePathJson = await executeExpression<string>("JSON.stringify(phonePath)");
    assert.deepEqual(JSON.parse(phonePathJson) as string[], expectedPath);
}

async function assertChoiceButtonWalksDecisionUnderSecondStartNode() {
    // Scenario: the file has two start nodes (Q_INSIDE_REPO_AT_START and B_LAUNCH); the phone shows a decision under B_LAUNCH.
    await openPuzzleSolverRulesWithErrorCapture();
    // Step: pick the decision that follows B_LAUNCH in the main view; the phone shows the B_LAUNCH slice with its choice buttons.
    await executeAndWaitForRender(dispatchNodeClick.bind(null, 'Q_JSONLS_GIVEN'));
    assert.ok((await listPhoneNodeIds()).includes('B_LAUNCH'));
    const buttonIds = await listPhoneChoiceButtonIds();
    assert.ok(buttonIds.length > 0, 'the phone shows at least one choice button');
    // Step: press the first choice button; the answer joins the path and the phone walks from B_LAUNCH.
    await executeAndWaitForRender(dispatchChoiceButtonClick.bind(null, buttonIds[0]));
    await assertNoPhoneErrorsAndPathIs([buttonIds[0]]);
    assert.ok((await listPhoneNodeIds()).includes('B_LAUNCH'));
}

function registerPhoneTwoStartNodesTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_phone_choice_button_walks_a_decision_under_the_second_start_node', assertChoiceButtonWalksDecisionUnderSecondStartNode);
}

describe('phone two start nodes', registerPhoneTwoStartNodesTests);
