import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { setServerLastOpenedPath, closeOpenedSecondPages, createDiagramFile, openSecondPage } from "./tabOwnFileHelpers.ts";

async function openFileInFirstTab(filePath: string, fileBytes: string) {
    await executeExpression(`renderOpenedFile(${JSON.stringify(filePath)}, ${JSON.stringify(fileBytes)})`);
}

async function openFileInSecondTab(filePath: string, fileBytes: string) {
    const secondTab = await openSecondPage();
    await setServerLastOpenedPath(filePath);
    await secondTab.evaluate(`renderOpenedFile(${JSON.stringify(filePath)}, ${JSON.stringify(fileBytes)})`);
}

async function appendLineThenSave(line: string) {
    await executeExpression(`codeBox.value += ${JSON.stringify("\n  " + line)}; document.getElementById('saveBtn').click()`);
}

function triggerNewWithSaveAsStub() {
    return executeExpression(`(() => {
        window.confirm = () => true;
        window.handleWrites = [];
        window.showSaveFilePicker = async () => ({ name: 'v2.mmd', createWritable: async () => ({ write: async (text) => { window.handleWrites.push(text); }, close: async () => {} }) });
        document.getElementById('newBtn').click();
    })()`);
}

async function assertSecondSaveWentToSaveAsHandle(fileV1: string, v1Bytes: string) {
    assert.equal(await executeExpression("window.handleWrites.length"), 2);
    assert.match(await executeExpression("window.handleWrites[1]"), /B_V2_SECOND/);
    assert.equal(readFileSync(fileV1, "utf8"), v1Bytes);
}

async function assertNewAndSaveAsEditsGoToNewFile() {
    // Step: the big file v1 is open in tab A, by path.
    const directory = mkdtempSync(join(tmpdir(), "task-93-"));
    const fileV1 = createDiagramFile(directory, "v1.mmd", "B_BIG_FILE");
    const v1Bytes = readFileSync(fileV1, "utf8");
    await setServerLastOpenedPath(fileV1);
    await openFileInFirstTab(fileV1, v1Bytes);
    // Step: File > New in tab A; a stub Save As picker records what its handle receives.
    await executeAndWaitForRender(triggerNewWithSaveAsStub);
    // Step: the new diagram is edited and saved with Save As; the handle gets the text.
    await appendLineThenSave('B_V2_FIRST["first"]');
    await waitForExpression("window.handleWrites.length === 1");
    assert.equal(await executeExpression("window.handleWrites.length"), 1);
    // Step: tab B opens the big file v1 (the server's last opened file is now v1).
    await openFileInSecondTab(fileV1, v1Bytes);
    // Step: tab A edits the new diagram again and saves.
    await appendLineThenSave('B_V2_SECOND["second"]');
    await waitForExpression("window.handleWrites.length === 2");
    // Step: the second save went to the Save As handle, and v1 on disk still holds its original bytes.
    await assertSecondSaveWentToSaveAsHandle(fileV1, v1Bytes);
}

async function assertSaveAfterSecondOpenWritesOnlySecondFile(file1: string, file2: string, bytes1: string, bytes2: string) {
    // Step: open file1, then file2, in the same tab; edit and save.
    await openFileInFirstTab(file1, bytes1);
    await openFileInFirstTab(file2, bytes2);
    await appendLineThenSave('B_EDIT_AFTER_SECOND_OPEN["edit"]');
    await waitForExpression(`document.getElementById('status').textContent === ${JSON.stringify('Saved ' + file2)}`);
    assert.match(readFileSync(file2, "utf8"), /B_EDIT_AFTER_SECOND_OPEN/);
    assert.equal(readFileSync(file1, "utf8"), bytes1);
}

async function assertDiskChangeOfHiddenFileDoesNotReachPage(hiddenFile: string) {
    // Step: a disk change of file1, which is no longer shown, does not reach the page.
    writeFileSync(hiddenFile, 'flowchart TD\n  B_ONE_CHANGED["changed"]\n');
    await waitMilliseconds(1000);
    assert.doesNotMatch(await executeExpression("codeBox.value"), /B_ONE_CHANGED/);
}

async function assertNamedDiagramSaveWritesOnlyNamedDiagram(file1: string, file2: string) {
    // Step: open a named diagram; an edit goes to it and to neither path file.
    const file1Bytes = readFileSync(file1, "utf8");
    const file2Bytes = readFileSync(file2, "utf8");
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await appendLineThenSave('B_EDIT_IN_NAMED["edit"]');
    await waitForExpression(`document.getElementById('status').textContent === ${JSON.stringify('Saved ' + getEditorFixtureName())}`);
    const namedOnDisk = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`)).text();
    assert.match(namedOnDisk, /B_EDIT_IN_NAMED/);
    assert.equal(readFileSync(file1, "utf8"), file1Bytes);
    assert.equal(readFileSync(file2, "utf8"), file2Bytes);
}

async function assertEachOpenReplacesSaveTarget() {
    // Step: two path files and one named diagram.
    const directory = mkdtempSync(join(tmpdir(), "task-93-open-"));
    const file1 = createDiagramFile(directory, "one.mmd", "B_ONE");
    const file2 = createDiagramFile(directory, "two.mmd", "B_TWO");
    const bytes1 = readFileSync(file1, "utf8");
    const bytes2 = readFileSync(file2, "utf8");
    await setServerLastOpenedPath(file1);
    await setServerLastOpenedPath(file2);
    await assertSaveAfterSecondOpenWritesOnlySecondFile(file1, file2, bytes1, bytes2);
    await assertDiskChangeOfHiddenFileDoesNotReachPage(file1);
    await assertNamedDiagramSaveWritesOnlyNamedDiagram(file1, file2);
}

function registerTabSaveTargetTests() {
    registerBrowserHooks(import.meta.url);
    afterEach(closeOpenedSecondPages);
    test("test_task_93_edits_after_new_and_save_as_go_to_the_new_file_even_when_another_tab_opens_the_old_file", assertNewAndSaveAsEditsGoToNewFile);
    test("test_task_93_each_open_replaces_the_save_target_and_a_save_writes_only_the_file_shown", assertEachOpenReplacesSaveTarget);
}

describe("tab save target", registerTabSaveTargetTests);
