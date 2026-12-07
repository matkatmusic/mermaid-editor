import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../browser-harness.ts";
// import { executeExpression, send, waitMilliseconds } from "../cdp.ts";
import { executeExpression, send, waitForExpression } from "../cdp.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getEditorFixtureName } from "../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../real-input.ts";

function getOldSource(): string {
    return [
        "flowchart TD",
        "  %% ==note==: old note",
        '  B_A["Alpha"]',
        '  B_B["Beta"]',
        "  B_A --> B_B",
        "%% ==size==: B_A 240 80",
        "%% ==align==: B_A left top",
        "%% ==note:[B_B]==: new note",
    ].join("\n");
}

function getPropsLineOfA(): string {
    return '  %% ==props==: {"blockId":"B_A","alignment":"top","justification":"left","width":240,"height":80,"note":"old note"}';
}

function getPropsLineOfB(): string {
    return '  %% ==props==: {"blockId":"B_B","note":"new note"}';
}

function getOpenPath(): string {
    return "/tmp/file-format-open.mmd";
}

function getBrokenSourceWithoutVersion(): string {
    return 'flowchart TD\n  %% ==props==: {"blockId":"B_A",}\n  B_A["Alpha"]';
}

async function loadFileWithText(text: string) {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: text });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // await waitMilliseconds(800);
}

async function readCodeBox(): Promise<string> {
    return executeExpression("codeBox.value");
}

async function assertAFileWithoutAVersionLoadsWithItsOldLinesAsPropsLines() {
    await loadFileWithText(getOldSource());
    const lines = (await readCodeBox()).split("\n");
    assert.deepEqual(lines.slice(0, 6), ["flowchart TD", getPropsLineOfA(), '  B_A["Alpha"]', getPropsLineOfB(), '  B_B["Beta"]', "  B_A --> B_B"]);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
}

async function assertSaveWritesFileFormatVersion2InTheFooter() {
    // Step: load an old file, then click a block, which saves the file.
    await loadFileWithText(getOldSource());
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(800);
    await waitForExpression('pendingSaveCount === 0');
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`)).text();
    assert.ok(saved.includes('"fileFormatVersion":2'), saved);
    assert.ok(saved.includes(getPropsLineOfA()), saved);
    assert.ok(!saved.includes("==size=="), saved);
}

async function assertABrokenPropsLineInAVersion2FileShowsAnErrorInThePage() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A",}\n  B_A["Alpha"]\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"fileFormatVersion":2,"lastSelectedNodeId":null}\n%%%%====';
    await loadFileWithText(source);
    const errorText: string = await executeExpression("document.getElementById('error').textContent");
    assert.ok(errorText.includes("JSON"), errorText);
    assert.equal(await executeExpression("document.querySelector('#error .error-line-link')?.dataset.line"), "2", errorText);
}

// Opens one good file, runs a load that must fail, and reads what the page holds.
async function readPageAfterFailedLoad(failingLoad: string) {
    await executeExpression(`renderOpenedFile(${JSON.stringify(getOpenPath())}, 'flowchart TD\\n  B_KEPT["Kept"]')`);
    // await waitMilliseconds(800);
    const failed: boolean = await executeExpression(`${failingLoad}.then(() => false, () => true)`);
    // return { failed, status: await executeExpression("document.getElementById('status').textContent") as string, source: await readCodeBox() };
    return { failed, shownPath: await executeExpression("document.getElementById('currentFileName').title") as string, source: await readCodeBox() };
}

async function assertAFailedOpenOfABrokenFileKeepsTheOpenFileAsTheSaveTarget() {
    const page = await readPageAfterFailedLoad(`renderOpenedFile('/tmp/file-format-broken.mmd', ${JSON.stringify(getBrokenSourceWithoutVersion())})`);
    assert.equal(page.failed, true);
    // assert.equal(page.status, getOpenPath());
    assert.equal(page.shownPath, getOpenPath());
    assert.ok(page.source.includes("B_KEPT"), page.source);
}

async function assertAFailedLoadOfABrokenDiagramKeepsTheOpenFileAsTheSaveTarget() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getBrokenSourceWithoutVersion() });
    const page = await readPageAfterFailedLoad(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    assert.equal(page.failed, true);
    assert.equal(await executeExpression("loadedPath"), getOpenPath());
    assert.ok(page.source.includes("B_KEPT"), page.source);
}

async function assertAFileWhoseFooterHasNoVersionLoadsWithItsOldLinesAsPropsLines() {
    await loadFileWithText(`${getOldSource()}\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"lastSelectedNodeId":null}\n%%%%====`);
    const lines = (await readCodeBox()).split("\n");
    assert.equal(lines[1], getPropsLineOfA());
    assert.equal(lines[3], getPropsLineOfB());
}

async function assertANoteWithCommasBracesAndQuotesIsSavedAndReadBack() {
    // Step: type the note in the Notes box and press Enter.
    const note = 'Text, with {commas} and "quotes"';
    await loadFileWithText('flowchart TD\n  B_A["Alpha"]\n  B_B["Beta"]\n  B_A --> B_B');
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    await executeExpression("(() => { const box = document.getElementById('nodeNotesInput'); box.focus(); box.select(); })()");
    await send("Input.insertText", { text: note });
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
    // Step: the diagram shows no error, and the box reads the note back after the file loads again.
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode("B_A");
    // await waitMilliseconds(300);
    assert.equal(await executeExpression("document.getElementById('nodeNotesInput').value"), note);
}

async function assertAVersion2FileIsLeftUnchanged() {
    const source = `${getOldSource()}\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% {"fileFormatVersion":2,"lastSelectedNodeId":null}\n%%%%====`;
    await loadFileWithText(source);
    assert.equal(await readCodeBox(), source);
}

function registerFileFormatVersionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_file_without_a_version_loads_with_its_old_lines_as_props_lines", assertAFileWithoutAVersionLoadsWithItsOldLinesAsPropsLines);
    test("test_save_writes_file_format_version_2_in_the_footer", assertSaveWritesFileFormatVersion2InTheFooter);
    test("test_a_broken_props_line_in_a_version_2_file_shows_an_error_in_the_page", assertABrokenPropsLineInAVersion2FileShowsAnErrorInThePage);
    test("test_a_failed_open_of_a_broken_file_keeps_the_open_file_as_the_save_target", assertAFailedOpenOfABrokenFileKeepsTheOpenFileAsTheSaveTarget);
    test("test_a_failed_load_of_a_broken_diagram_keeps_the_open_file_as_the_save_target", assertAFailedLoadOfABrokenDiagramKeepsTheOpenFileAsTheSaveTarget);
    test("test_a_file_whose_footer_has_no_version_loads_with_its_old_lines_as_props_lines", assertAFileWhoseFooterHasNoVersionLoadsWithItsOldLinesAsPropsLines);
    test("test_a_note_with_commas_braces_and_quotes_is_saved_and_read_back", assertANoteWithCommasBracesAndQuotesIsSavedAndReadBack);
    test("test_a_version_2_file_is_left_unchanged", assertAVersion2FileIsLeftUnchanged);
}

describe("file format version", registerFileFormatVersionTests);
