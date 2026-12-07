import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, send, waitForExpression, waitForFunction, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, send, waitForExpression, waitForFunction } from "../../cdp.ts";

// Each new page counts its open server reads, so a test can wait until the old page has none.
function getCountOpenReadsScript(): string {
    return `window.openReadCount = 0;
const readFromServer = window.fetch;
window.fetch = (...request) => {
    window.openReadCount++;
    return readFromServer(...request).finally(() => window.openReadCount--);
};`;
}

async function launchPageThatCountsItsReads() {
    await send("Page.addScriptToEvaluateOnNewDocument", { source: getCountOpenReadsScript() });
    await loadPageAgain();
}

// The reply comes after the new page replaces the old one.
async function loadPageAgain() {
    await send("Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction("loadDiagram");
}

function getLastOpenedFilePath(): string {
    return join(process.env.SHARED_DIAGRAMS_DIR!, ".last-opened.json");
}

function getIsMessageShownExpression(): string {
    return "document.getElementById('openFileMessage')?.checkVisibility() === true";
}

interface PreviousFile {
    name?: string;
    path?: string;
}

interface CenterDistance {
    x: number;
    y: number;
}

// Starts the page again with a tab history; null means no history.
async function launchPageAgain(tabFile: PreviousFile | null, lastOpenedFile: PreviousFile) {
    // Wait for the old page to finish its start, so it cannot change the tab history.
    await waitForExpression(`state.watcher?.readyState === 1 || ${getIsMessageShownExpression()}`);
    if (tabFile)
        await executeExpression(`sessionStorage.setItem('tabOpenedFile', ${JSON.stringify(JSON.stringify(tabFile))})`);
    else
        await executeExpression("sessionStorage.removeItem('tabOpenedFile')");
    // The old page's watcher reads its diagram late, and that read writes the last-opened file.
    await executeExpression("state.watcher?.close()");
    // await waitMilliseconds(300);
    await waitForExpression("window.openReadCount === 0");
    writeFileSync(getLastOpenedFilePath(), JSON.stringify(lastOpenedFile));
    // await send("Page.reload");
    // await waitMilliseconds(300);
    // await waitForFunction("loadDiagram");
    await loadPageAgain();
}

async function assertOpenFileMessageIsCentered() {
    const distance = await executeExpression<CenterDistance>(`(() => {
        const textRange = document.createRange();
        textRange.selectNodeContents(document.getElementById('openFileMessage'));
        const message = textRange.getBoundingClientRect();
        const area = document.getElementById('output').getBoundingClientRect();
        return { x: Math.abs(message.x + message.width / 2 - area.x - area.width / 2), y: Math.abs(message.y + message.height / 2 - area.y - area.height / 2) };
    })()`);
    assert.ok(distance.x <= 2, JSON.stringify(distance));
    assert.ok(distance.y <= 2, JSON.stringify(distance));
}

async function assertPageShowsOpenAFile() {
    await waitForExpression(getIsMessageShownExpression());
    // Step: the message has the text, and no diagram is loaded.
    assert.equal(await executeExpression("document.getElementById('openFileMessage').textContent"), "Open a file");
    assert.equal(await executeExpression("codeBox.value"), "");
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // Step: the area holds no drawing and does not scroll, so the message stays where it is.
    assert.equal(await executeExpression("document.querySelector('#diagram svg')"), null);
    assert.equal(await executeExpression("(() => { const area = document.getElementById('output'); return area.scrollHeight <= area.clientHeight && area.scrollWidth <= area.clientWidth; })()"), true, "the area scrolls");
    // Step: the message is in the center of the main diagram area.
    await assertOpenFileMessageIsCentered();
    // // Step: the diagram menu lists the diagrams, so the user can pick one.
    // await waitForExpression("document.getElementById('diagramSelect').options.length > 1");
}

async function assertNewTabShowsOpenAFileWhenLastOpenedFileIsDeleted() {
    await launchPageAgain(null, { path: join(mkdtempSync(join(tmpdir(), "missing-last-file-")), "gone.mmd") });
    await assertPageShowsOpenAFile();
    rmSync(getLastOpenedFilePath());
}

async function assertNewTabShowsOpenAFileWhenLastOpenedDiagramIsDeleted() {
    await launchPageAgain(null, { name: "gone.mmd" });
    await assertPageShowsOpenAFile();
}

async function assertReloadedTabShowsOpenAFileWhenItsDiagramIsDeleted() {
    await launchPageAgain({ name: "gone.mmd" }, { name: "accountability.mmd" });
    await assertPageShowsOpenAFile();
}

async function assertReloadedTabShowsOpenAFileWhenItsOpenedFileIsDeleted() {
    // Step: the server learns the path while the file is there, then the file is deleted.
    const path = join(mkdtempSync(join(tmpdir(), "missing-tab-file-")), "tab.mmd");
    writeFileSync(path, "flowchart TD\n");
    writeFileSync(getLastOpenedFilePath(), JSON.stringify({ path }));
    await (await fetch(`http://localhost:${SERVER_PORT}/api/last-opened`)).text();
    rmSync(path);
    // Step: the tab does not take the file that a different tab opened last.
    await launchPageAgain({ path }, { name: "accountability.mmd" });
    await assertPageShowsOpenAFile();
}

async function assertLoadingADiagramRemovesOpenAFile() {
    await launchPageAgain({ name: "gone.mmd" }, { name: "accountability.mmd" });
    await waitForExpression(getIsMessageShownExpression());
    await executeExpression("loadDiagram('accountability.mmd')");
    assert.equal(await executeExpression(getIsMessageShownExpression()), false);
}

function registerMissingPreviousFileTests() {
    // registerBrowserHooks(import.meta.url);
    registerBrowserHooks(import.meta.url, launchPageThatCountsItsReads);
    test("test_a_new_tab_shows_open_a_file_when_the_last_opened_file_is_deleted", assertNewTabShowsOpenAFileWhenLastOpenedFileIsDeleted);
    test("test_a_new_tab_shows_open_a_file_when_the_last_opened_diagram_is_deleted", assertNewTabShowsOpenAFileWhenLastOpenedDiagramIsDeleted);
    test("test_a_reloaded_tab_shows_open_a_file_when_its_diagram_is_deleted", assertReloadedTabShowsOpenAFileWhenItsDiagramIsDeleted);
    test("test_a_reloaded_tab_shows_open_a_file_when_its_opened_file_is_deleted", assertReloadedTabShowsOpenAFileWhenItsOpenedFileIsDeleted);
    test("test_loading_a_diagram_removes_open_a_file", assertLoadingADiagramRemovesOpenAFile);
}

describe("missing previous file", registerMissingPreviousFileTests);
