import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource, writeFixtureOnDisk } from "../../editor-helpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

function getBlocks(): string[] {
    return ["flowchart TD", '  B_ONE["One"]'];
}

async function setSourceAndRender(classDefLine: string) {
    await resetEditorFixture();
    await setEditorSource([...getBlocks(), classDefLine].join("\n"));
    await waitForRender();
}

function readErrorText() {
    return executeExpression<string>("document.getElementById('error').textContent");
}

async function assertClassDefWithSpaceShowsErrorWithLineNumber() {
    await setSourceAndRender("  classDef high-level job fill:#d9ff1a,stroke:#000000,fill:#3370ff");
    assert.match(await readErrorText(), /Line 3: The text after the class name "high-level" is not a style list\. A class name can not have a space\./);
    assert.equal(await executeExpression("document.querySelector('#error button[data-line=\"3\"]').textContent"), "Line 3");
}

async function assertClassDefWithTwoNamesAndCommaShowsError() {
    await setSourceAndRender("  classDef red,blue fill:#ff0000");
    assert.match(await readErrorText(), /Line 3: Class name "red,blue": A class name can not have ","\./);
}

async function assertLoadedFileWithTwoColorNamesKeepsBothAndShowsError() {
    const source = [...getBlocks(), "  B_ONE:::red", "  class B_ONE blue"].join("\n");
    await writeFixtureOnDisk(source);
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    assert.match(await executeExpression<string>("codeBox.value"), /B_ONE:::red\n  class B_ONE blue/);
    assert.match(await readErrorText(), /Line 4: block "B_ONE" has two color names: "red" and "blue"\. A block can have only one\./);
}

async function assertErrorGoesAwayWhenClassDefLineIsCorrect() {
    await setSourceAndRender("  classDef a:b fill:#ff0000");
    await setEditorSource([...getBlocks(), "  classDef a-b fill:#ff0000"].join("\n"));
    await waitForRender();
    assert.equal(await readErrorText(), "");
}

async function assertLoadedFileWithTwoNamesInOneClassDefShowsTwoClassDefsAndNoError() {
    const source = [...getBlocks(), "  classDef red,blue fill:#ff0000"].join("\n");
    await writeFixtureOnDisk(source);
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    const lines = await executeExpression<string[]>("codeBox.value.split('\\n')");
    assert.deepEqual(lines.slice(0, 4), [...getBlocks(), "  classDef red fill:#ff0000", "  classDef blue fill:#ff0000"]);
    assert.equal(await readErrorText(), "");
}

async function assertSaveOfTypedLineWithTwoNamesKeepsTypedLineAndItsError() {
    await writeFixtureOnDisk([...getBlocks(), "  classDef green fill:#00ff00"].join("\n"));
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await setEditorSource([...getBlocks(), "  classDef red,blue fill:#ff0000"].join("\n"));
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-fill'); input.value = '#0000ff'; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression("window.editorActionPromise");
    await executeExpression("document.getElementById('classesDialog').close()");
    // The watch event of this save arrives after the save.
    await waitMilliseconds(700);
    assert.match(await executeExpression<string>("codeBox.value"), /classDef red,blue fill:#0000ff/);
    assert.match(await readErrorText(), /Class name "red,blue"/);
}

async function assertSavedFileHasTwoClassDefsAfterEdit() {
    const source = [...getBlocks(), "  classDef red,blue fill:#ff0000"].join("\n");
    await writeFixtureOnDisk(source);
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-fill'); input.value = '#00ff00'; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression("window.editorActionPromise");
    await executeExpression("document.getElementById('classesDialog').close()");
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`)).text();
    assert.ok(!saved.includes("classDef red,blue"), saved);
    assert.ok(saved.includes("classDef blue fill:#ff0000"), saved);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_class_def_with_a_space_in_the_name_shows_an_error_with_its_line_number", assertClassDefWithSpaceShowsErrorWithLineNumber);
    test("test_a_class_def_with_two_names_and_a_comma_shows_an_error", assertClassDefWithTwoNamesAndCommaShowsError);
    test("test_a_loaded_file_with_two_color_names_for_one_block_keeps_both_and_shows_an_error", assertLoadedFileWithTwoColorNamesKeepsBothAndShowsError);
    test("test_the_error_goes_away_when_the_class_def_line_is_correct", assertErrorGoesAwayWhenClassDefLineIsCorrect);
    test("test_a_loaded_file_with_two_names_in_one_class_def_shows_two_class_defs_and_no_error", assertLoadedFileWithTwoNamesInOneClassDefShowsTwoClassDefsAndNoError);
    test("test_a_save_of_a_typed_line_with_two_names_keeps_the_typed_line_and_its_error", assertSaveOfTypedLineWithTwoNamesKeepsTypedLineAndItsError);
    test("test_the_saved_file_has_the_two_class_defs_after_an_edit", assertSavedFileHasTwoClassDefsAfterEdit);
}

if (import.meta.main) {
    main();
}
