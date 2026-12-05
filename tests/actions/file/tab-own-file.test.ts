import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { setServerLastOpenedPath, closeOpenedSecondPages, createDiagramFile, openSecondPage, refreshFirstPage } from "./tab-own-file-helpers.ts";

type SecondPage = Awaited<ReturnType<typeof openSecondPage>>;

interface TwoFiles {
    file1: string;
    file2: string;
}

function getSharedDiagramsDirectory(): string {
    return process.env.SHARED_DIAGRAMS_DIR!;
}

function getShowOpenedFileExpression(file: string): string {
    return `renderOpenedFile(${JSON.stringify(file)}, ${JSON.stringify(readFileSync(file, "utf8"))})`;
}

async function waitForWatchersOfBothTabs(tabB: SecondPage) {
    await waitForExpression('state.watcher.readyState === 1');
    await waitForExpression('state.watcher.readyState === 1', 5000, tabB.evaluate);
}

async function createTwoFilesTheServerMayUse(): Promise<TwoFiles> {
    const directory = mkdtempSync(join(tmpdir(), "tab-own-file-"));
    const file1 = createDiagramFile(directory, "file1.mmd", "B_FILE_ONE");
    const file2 = createDiagramFile(directory, "file2.mmd", "B_FILE_TWO");
    await setServerLastOpenedPath(file1);
    await setServerLastOpenedPath(file2);
    return { file1, file2 };
}

async function openEachFileInItsOwnTab(files: TwoFiles, tabB: SecondPage) {
    await executeExpression(getShowOpenedFileExpression(files.file1));
    await tabB.evaluate(getShowOpenedFileExpression(files.file2));
    // await waitMilliseconds(1000);
    await waitForWatchersOfBothTabs(tabB);
}

async function assertEachTabShowsItsOwnFile(files: TwoFiles, tabB: SecondPage) {
    assert.match(await executeExpression("codeBox.value"), /B_FILE_ONE/);
    // assert.equal(await executeExpression("document.getElementById('status').textContent"), files.file1);
    assert.equal(await executeExpression("document.getElementById('currentFileName').title"), files.file1);
    assert.match(await tabB.evaluate("codeBox.value"), /B_FILE_TWO/);
    // assert.equal(await tabB.evaluate("document.getElementById('status').textContent"), files.file2);
    assert.equal(await tabB.evaluate("document.getElementById('currentFileName').title"), files.file2);
}

async function assertEditSavedInTabAWritesOnlyFile1(files: TwoFiles) {
    await executeExpression("codeBox.value += '\\n  B_EDIT_IN_A[\"edit\"]'; document.getElementById('saveBtn').click()");
    // await waitMilliseconds(800);
    await waitForExpression(`document.getElementById('status').textContent === ${JSON.stringify('Saved ' + files.file1)}`);
    assert.match(readFileSync(files.file1, "utf8"), /B_EDIT_IN_A/);
    assert.doesNotMatch(readFileSync(files.file2, "utf8"), /B_EDIT_IN_A/);
}

async function assertChangeOfFile2OnDiskReachesTabBOnly(files: TwoFiles, tabB: SecondPage) {
    writeFileSync(files.file2, 'flowchart TD\n  B_FILE_TWO_CHANGED["changed on disk"]\n');
    // await waitMilliseconds(1000);
    // the negative assert on tab A stays after it
    await waitForExpression("codeBox.value.includes('B_FILE_TWO_CHANGED')", 5000, tabB.evaluate);
    assert.match(await tabB.evaluate("codeBox.value"), /B_FILE_TWO_CHANGED/);
    assert.doesNotMatch(await executeExpression("codeBox.value"), /B_FILE_TWO_CHANGED/);
}

async function assertReloadingTabAKeepsFile1() {
    await refreshFirstPage();
    assert.match(await executeExpression("codeBox.value"), /B_FILE_ONE/);
    assert.doesNotMatch(await executeExpression("codeBox.value"), /B_FILE_TWO/);
}

async function assertEachTabKeepsShowsAndSavesItsOwnOpenedFile() {
    // Step: two files on disk; the server may use both paths.
    const files = await createTwoFilesTheServerMayUse();
    // Step: tab A opens file1; tab B opens file2.
    const tabB = await openSecondPage();
    await openEachFileInItsOwnTab(files, tabB);
    // Step: each tab shows its own file, text and name.
    await assertEachTabShowsItsOwnFile(files, tabB);
    // Step: an edit saved in tab A writes only file1.
    await assertEditSavedInTabAWritesOnlyFile1(files);
    // Step: a change of file2 on disk reaches tab B only.
    await assertChangeOfFile2OnDiskReachesTabBOnly(files, tabB);
    // Step: reloading tab A keeps file1 (tab B's open does not take over).
    await assertReloadingTabAKeepsFile1();
}

async function assertReloadedTabKeepsItsOwnNamedDiagram() {
    // Step: tab A opens one diagram of the diagrams folder; tab B opens another.
    const tabB = await openSecondPage();
    await executeExpression("loadDiagram('accountability.mmd')");
    await tabB.evaluate(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    // await waitMilliseconds(1000);
    // Step: reloading tab A shows accountability.mmd again, not the file tab B opened last.
    await refreshFirstPage();
    assert.match(await executeExpression("codeBox.value"), /RAISE_ISSUE/);
}

async function openOneFileInBothTabs(file: string, tabB: SecondPage) {
    await executeExpression(getShowOpenedFileExpression(file));
    await tabB.evaluate(getShowOpenedFileExpression(file));
    // await waitMilliseconds(1000);
    await waitForWatchersOfBothTabs(tabB);
}

async function waitForNewTextInBothTabs(tabB: SecondPage) {
    // await waitMilliseconds(1000);
    await waitForExpression("codeBox.value.includes('B_SHARED_AFTER')");
    await waitForExpression("codeBox.value.includes('B_SHARED_AFTER')", 5000, tabB.evaluate);
}

async function assertTwoTabsOnTheSameFileBothGetTheLiveReload() {
    // Step: one file on disk, opened in two tabs.
    const directory = mkdtempSync(join(tmpdir(), "tab-same-file-"));
    const file = createDiagramFile(directory, "shared.mmd", "B_SHARED_BEFORE");
    await setServerLastOpenedPath(file);
    const tabB = await openSecondPage();
    await openOneFileInBothTabs(file, tabB);
    // Step: the file changes on disk.
    writeFileSync(file, 'flowchart TD\n  B_SHARED_AFTER["after"]\n');
    await waitForNewTextInBothTabs(tabB);
    // Step: both tabs show the new text.
    assert.match(await executeExpression("codeBox.value"), /B_SHARED_AFTER/);
    assert.match(await tabB.evaluate("codeBox.value"), /B_SHARED_AFTER/);
}

async function assertEditorKeepsItsTextWhenTheOpenedFileIsDeleted() {
    // Step: the page shows an opened file and watches it.
    const file = createDiagramFile(mkdtempSync(join(tmpdir(), "deleted-file-")), "deleted.mmd", "B_DELETED");
    await setServerLastOpenedPath(file);
    await executeExpression(getShowOpenedFileExpression(file));
    await waitForExpression('state.watcher.readyState === 1');
    await waitMilliseconds(500);
    // Step: the file is deleted; the watch reports it within 100 ms.
    unlinkSync(file);
    await waitMilliseconds(1000);
    // Step: the editor still shows the text of the file.
    assert.match(await executeExpression("codeBox.value"), /B_DELETED/);
    // Step: later tests do not see the deleted path.
    unlinkSync(join(getSharedDiagramsDirectory(), ".last-opened.json"));
}

async function assertNewTabWithNoHistoryOpensWhatAFreshPageOpens() {
    // Step: the last diagram opened by any tab is accountability.mmd.
    await executeExpression("loadDiagram('accountability.mmd')");
    // await waitMilliseconds(500);
    // Step: a new tab has no session history, so it opens that diagram.
    const tabB = await openSecondPage();
    assert.match(await tabB.evaluate("codeBox.value"), /RAISE_ISSUE/);
}

function registerTabOwnFileTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(closeOpenedSecondPages);
    test("test_each_tab_keeps_shows_and_saves_its_own_opened_file", assertEachTabKeepsShowsAndSavesItsOwnOpenedFile);
    test("test_a_reloaded_tab_keeps_its_own_named_diagram", assertReloadedTabKeepsItsOwnNamedDiagram);
    test("test_two_tabs_on_the_same_file_both_get_the_live_reload", assertTwoTabsOnTheSameFileBothGetTheLiveReload);
    test("test_the_editor_keeps_its_text_when_the_opened_file_is_deleted", assertEditorKeepsItsTextWhenTheOpenedFileIsDeleted);
    test("test_a_new_tab_with_no_history_opens_what_a_fresh_page_opens", assertNewTabWithNoHistoryOpensWhatAFreshPageOpens);
}

describe("tab own file", registerTabOwnFileTests);
