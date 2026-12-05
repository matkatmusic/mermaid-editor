import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getNewDocumentSource } from "./fileMenuHelpers.ts";

interface SaveDialogResult {
    afterOpenSave: { writes: string[]; saveDialogs: number };
    writes: string[];
    saveDialogs: number;
}

interface CancelDialogResult {
    messages: string[];
    unchanged: boolean;
}

function getFakeHandleScript() {
    return `    const fakeHandle = (name, text) => ({
      name,
      getFile: async () => new File([text], name),
      createWritable: async () => ({ write: async (data) => writes.push(name + ':' + data), close: async () => {} }),
    });`;
}

function getFakeSaveGlobalsScript() {
    return `    // const writes = [];
    window.writes = [];
    // const originalFetch = window.fetch;
    window.originalFetch = window.fetch;
    // const originalSave = window.showSaveFilePicker;
    window.originalSave = window.showSaveFilePicker;
    // let saveDialogs = 0;
    window.saveDialogs = 0;`;
}

function getFakeOpenFileFetchScript() {
    return `    window.fetch = async (url, opts) => {
      if (!String(url).startsWith('/api/open-file'))
        return originalFetch(url, opts);
      if (opts && opts.method === 'PUT') {
        writes.push('opened.mmd:' + opts.body);
        return new Response('OK');
      }
      return Response.json({ path: '/tmp/opened.mmd', text: 'flowchart TD\\n  B_OPENED[Opened]' });
    };`;
}

function getInstallFakeSaveDialogsScript() {
    const lines = [
        '(() => {',
        getFakeSaveGlobalsScript(),
        getFakeHandleScript(),
        getFakeOpenFileFetchScript(),
        "    window.showSaveFilePicker = async () => { saveDialogs++; return fakeHandle('picked.mmd', ''); };",
        "    document.getElementById('openFileBtn').click();",
        '  })()',
    ];
    return lines.join('\n');
}

function getRecordSavesAfterOpenAndClickNewScript() {
    return `(() => {
    // const afterOpenSave = { writes: writes.slice(), saveDialogs };
    window.afterOpenSave = { writes: writes.slice(), saveDialogs };
    document.getElementById('newBtn').click();
  })()`;
}

function getRestoreAndCollectSaveResultScript() {
    return `(() => {
    window.fetch = originalFetch;
    window.showSaveFilePicker = originalSave;
    return JSON.stringify({ afterOpenSave, writes, saveDialogs });
  })()`;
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

function parseSaveDialogResult(text: string) {
    return JSON.parse(text) as SaveDialogResult;
}

function parseCancelDialogResult(text: string) {
    return JSON.parse(text) as CancelDialogResult;
}

async function openFileThenSaveTwiceAfterNew() {
    await executeExpression(getInstallFakeSaveDialogsScript());
    // await new Promise(r => setTimeout(r, 300));
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_OPENED-\"]')");
    await executeExpression("document.getElementById('saveBtn').click()");
    // await new Promise(r => setTimeout(r, 200));
    await waitForExpression("document.getElementById('status').textContent === 'Saved /tmp/opened.mmd'");
    await executeExpression(getRecordSavesAfterOpenAndClickNewScript());
    // await new Promise(r => setTimeout(r, 200));
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_NEW-\"]')");
    await executeExpression("document.getElementById('saveBtn').click()");
    // await new Promise(r => setTimeout(r, 200));
    await waitForExpression("document.getElementById('status').textContent === 'Saved picked.mmd'");
    await executeExpression("document.getElementById('saveBtn').click()");
    // await new Promise(r => setTimeout(r, 200));
    await waitForExpression("writes.length === 3");
}

async function assertSaveOverwritesTheOpenedFileAndSaveAsUsesTheOsDialog() {
    // Scenario: fake OS file dialogs record every write, so no real disk file is touched.
    await openFileThenSaveTwiceAfterNew();
    const resultText = await executeExpression<string>(getRestoreAndCollectSaveResultScript());
    const result = parseSaveDialogResult(resultText);
    // Step: Save after Open File overwrites the opened file without any dialog.
    assert.deepEqual(result.afterOpenSave, { writes: ['opened.mmd:flowchart TD\n  B_OPENED[Opened]'], saveDialogs: 0 });
    // Step: Save on a new diagram shows the Save-As dialog once; the second Save reuses the picked file.
    assert.equal(result.saveDialogs, 1);
    assert.deepEqual(result.writes.slice(1), [`picked.mmd:${getNewDocumentSource()}`, `picked.mmd:${getNewDocumentSource()}`]);
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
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

function registerFileMenuDialogTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_save_overwrites_the_opened_file_and_save_as_uses_the_os_dialog', assertSaveOverwritesTheOpenedFileAndSaveAsUsesTheOsDialog);
    test('test_canceling_the_open_dialog_logs_a_message_and_leaves_the_diagram_unchanged', assertCancelingTheOpenDialogLogsAMessageAndLeavesTheDiagramUnchanged);
}

describe("file menu dialogs", registerFileMenuDialogTests);
