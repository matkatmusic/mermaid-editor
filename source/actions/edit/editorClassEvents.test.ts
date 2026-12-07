import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { fillClassEditor } from "../../../tests/classHelpers.ts";

function getSourceText() {
    return ["flowchart TD", '  B_ONE["One"]', "  classDef red fill:#ff0000,stroke:#000000"].join("\n");
}

async function openNewClassEditor() {
    await executeExpression("document.getElementById('classEditorDialog').close(); document.getElementById('classesDialog').close()");
    await resetEditorFixture();
    await setEditorSource(getSourceText());
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await executeExpression("document.getElementById('classesNewBtn').click()");
}

async function triggerCreateClick() {
    await executeExpression("document.getElementById('classEditorCreateBtn').click()");
    await executeExpression("window.editorActionPromise");
}

function readNewClassError() {
    return executeExpression<string>("document.getElementById('classEditorError').textContent");
}

function readSource() {
    return executeExpression<string>("codeBox.value");
}

async function assertCreateWithEmptyNameShowsNameIsRequired() {
    // Scenario: clicking Create with an empty name shows an error and writes nothing.
    await openNewClassEditor();
    await fillClassEditor("", "#ffffff", "#000000");
    await triggerCreateClick();
    assert.equal(await readNewClassError(), "Name is required.");
    assert.equal(await readSource(), getSourceText());
}

async function assertCreateWithExistingNameShowsAlreadyExists() {
    // Scenario: clicking Create with the name of an existing class shows an error and writes nothing.
    await openNewClassEditor();
    await fillClassEditor("red", "#ffffff", "#000000");
    await triggerCreateClick();
    assert.equal(await readNewClassError(), 'Class "red" already exists.');
    assert.equal(await readSource(), getSourceText());
}

async function assertCreateWithNewNameWritesClassAndClosesDialog() {
    // Scenario: clicking Create with a new name writes the class to the source and closes the editor.
    await openNewClassEditor();
    await fillClassEditor("blue", "#0000ff", "#000000");
    await triggerCreateClick();
    assert.ok((await readSource()).includes("classDef blue fill:#0000ff"));
    assert.equal(await executeExpression("document.getElementById('classEditorDialog').open"), false);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_create_with_an_empty_name_shows_name_is_required", assertCreateWithEmptyNameShowsNameIsRequired);
    test("test_create_with_an_existing_name_shows_already_exists", assertCreateWithExistingNameShowsAlreadyExists);
    test("test_create_with_a_new_name_writes_the_class_and_closes_the_dialog", assertCreateWithNewNameWritesClassAndClosesDialog);
}

if (import.meta.main) {
    main();
}
