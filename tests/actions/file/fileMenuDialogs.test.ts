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

function parseSaveDialogResult(text: string) {
    return JSON.parse(text) as SaveDialogResult;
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

function registerFileMenuDialogTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_save_overwrites_the_opened_file_and_save_as_uses_the_os_dialog', assertSaveOverwritesTheOpenedFileAndSaveAsUsesTheOsDialog);
}

describe("file menu dialogs", registerFileMenuDialogTests);
