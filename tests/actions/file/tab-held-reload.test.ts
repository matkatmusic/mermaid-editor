import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { setServerLastOpenedPath, createDiagramFile } from "./tab-own-file-helpers.ts";

// Holds every reload of the opened file's disk text until the test releases it.
async function installOpenedFileReloadHold() {
    await executeExpression(`(() => {
        window.heldReloads = [];
        window.confirmCalls = 0;
        window.confirm = () => { window.confirmCalls++; return true; };
        window.realFetch = window.fetch;
        window.fetch = (url, options) => {
            if (String(url).includes('/api/opened-file'))
                return new Promise((resolve) => window.heldReloads.push(resolve));
            return window.realFetch(url, options);
        };
    })()`);
}

async function resetFetchToRealFetch() {
    await executeExpression("if (window.realFetch) { window.fetch = window.realFetch; window.realFetch = null; }");
}

async function openFileWithRunningWatcher(file: string) {
    await executeExpression(`renderOpenedFile(${JSON.stringify(file)}, ${JSON.stringify(readFileSync(file, "utf8"))})`);
    // await waitMilliseconds(800);
    await waitForExpression('state.watcher.readyState === 1');
}

async function triggerHeldReloadByChangingFile(file: string, changedText: string) {
    await installOpenedFileReloadHold();
    writeFileSync(file, changedText);
    // await waitMilliseconds(800);
    await waitForExpression("window.heldReloads.length >= 1");
    assert.equal(await executeExpression("window.heldReloads.length"), 1);
}

async function dispatchNewButtonClick() {
    // await executeExpression("document.getElementById('newBtn').click()");
    // await waitMilliseconds(500);
    await executeExpression("document.getElementById('newBtn').click()");
}

async function assertNewDocumentStaysWithoutQuestion() {
    assert.match(await executeExpression("codeBox.value"), /B_NEW/);
    assert.doesNotMatch(await executeExpression("codeBox.value"), /B_OLD_FILE_CHANGED/);
    assert.equal(await executeExpression("window.confirmCalls"), 0);
}

async function assertReloadStartedBeforeFileNewDoesNotReplaceNewDocument() {
    // Step: a path file is open and its watcher is running.
    const directory = mkdtempSync(join(tmpdir(), "task-92-new-"));
    const file = createDiagramFile(directory, "old.mmd", "B_OLD_FILE");
    await setServerLastOpenedPath(file);
    await openFileWithRunningWatcher(file);
    // Step: the file changes on disk; the reload starts and is held.
    await triggerHeldReloadByChangingFile(file,'flowchart TD\n  B_OLD_FILE_CHANGED["changed"]\n');
    // Step: File > New.
    await executeAndWaitForRender(dispatchNewButtonClick);
    // Step: the held reload arrives with the old file's changed text.
    await executeExpression("window.heldReloads.shift()(new Response('flowchart TD\\n  B_OLD_FILE_CHANGED[\"changed\"]\\n'))");
    await waitMilliseconds(500);
    // Step: the new document stays and no question shows.
    await assertNewDocumentStaysWithoutQuestion();
}

async function assertSecondFileStaysWithoutQuestion() {
    assert.match(await executeExpression("codeBox.value"), /B_SECOND_FILE/);
    assert.doesNotMatch(await executeExpression("codeBox.value"), /B_FIRST_FILE_CHANGED/);
    assert.equal(await executeExpression("window.confirmCalls"), 0);
}

async function openSecondFileWhileHeldReloadArrives(file2: string) {
    await executeExpression(`(() => {
        renderOpenedFile(${JSON.stringify(file2)}, ${JSON.stringify(readFileSync(file2, "utf8"))});
        window.heldReloads.shift()(new Response('flowchart TD\\n  B_FIRST_FILE_CHANGED["changed"]\\n'));
    })()`);
}

async function assertReloadStartedBeforeOpenFileDoesNotReplaceNextFile() {
    // Step: file1 is open and its watcher is running.
    const directory = mkdtempSync(join(tmpdir(), "task-92-open-"));
    const file1 = createDiagramFile(directory, "first.mmd", "B_FIRST_FILE");
    const file2 = createDiagramFile(directory, "second.mmd", "B_SECOND_FILE");
    await setServerLastOpenedPath(file1);
    await setServerLastOpenedPath(file2);
    await openFileWithRunningWatcher(file1);
    // Step: file1 changes on disk; the reload starts and is held.
    await triggerHeldReloadByChangingFile(file1,'flowchart TD\n  B_FIRST_FILE_CHANGED["changed"]\n');
    // Step: file2 starts to open, and in the same step the held reload arrives.
    await openSecondFileWhileHeldReloadArrives(file2);
    await waitMilliseconds(1000);
    // Step: file2 stays and no question shows.
    await assertSecondFileStaysWithoutQuestion();
}

function registerTabHeldReloadTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(resetFetchToRealFetch);
    test("test_task_92_a_reload_started_before_file_new_does_not_replace_the_new_document", assertReloadStartedBeforeFileNewDoesNotReplaceNewDocument);
    test("test_task_92_a_reload_started_before_open_file_does_not_replace_the_next_file", assertReloadStartedBeforeOpenFileDoesNotReplaceNextFile);
}

describe("tab held reload", registerTabHeldReloadTests);
