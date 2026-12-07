import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

interface CancelDialogResult {
    messages: string[];
    unchanged: boolean;
}

function getInstallFakeCanceledOpenDialogScript() {
    return `(() => {
    // const originalFetch = window.fetch;
    window.originalFetch = window.fetch;
    // const originalLog = console.log;
    window.originalLog = console.log;
    // const messages = [];
    window.messages = [];
    window.before = codeBox.value;
    window.fetch = async (url, opts) => url === '/api/open-file' ? new Response(null, { status: 204 }) : originalFetch(url, opts);
    console.log = (...args) => { messages.push(args.join(' ')); };
    document.getElementById('openFileBtn').click();
  })()`;
}

function getRestoreAndCollectCancelResultScript() {
    return `(() => {
    window.fetch = originalFetch;
    console.log = originalLog;
    // return JSON.stringify({ messages, unchanged: document.getElementById('code').value === before });
    return JSON.stringify({ messages, unchanged: codeBox.value === before });
  })()`;
}

function parseCancelDialogResult(text: string) {
    return JSON.parse(text) as CancelDialogResult;
}

async function assertCancelingTheOpenDialogLogsAMessageAndLeavesTheDiagramUnchanged() {
    // Scenario: the user dismisses the OS open dialog; the server answers 204.
    await executeExpression(getInstallFakeCanceledOpenDialogScript());
    // await new Promise(r => setTimeout(r, 200));
    await waitForExpression("messages.includes('User canceled Open File')");
    const resultText = await executeExpression<string>(getRestoreAndCollectCancelResultScript());
    const result = parseCancelDialogResult(resultText);
    // Step: the cancel is logged once and nothing else changes.
    assert.ok(result.messages.includes('User canceled Open File'));
    assert.equal(result.unchanged, true);
}

function registerFileMenuDialogCancelTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_canceling_the_open_dialog_logs_a_message_and_leaves_the_diagram_unchanged', assertCancelingTheOpenDialogLogsAMessageAndLeavesTheDiagramUnchanged);
}

describe("file menu dialogs cancel", registerFileMenuDialogCancelTests);
