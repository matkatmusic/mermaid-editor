import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

// registerBrowserHooks(import.meta.url, openEditorDrawer);

// const SOURCE = ["flowchart TD", '  B_ONE["One"]', "  classDef red fill:#ff0000,stroke:#000000", "  classDef blue fill:#0000ff,stroke:#000000"].join("\n");
function getClassesSource() {
    return ["flowchart TD", '  B_ONE["One"]', "  classDef red fill:#ff0000,stroke:#000000", "  classDef blue fill:#0000ff,stroke:#000000"].join("\n");
}

async function openClassesWindow() {
    await executeExpression("document.getElementById('classEditorDialog').close(); document.getElementById('classesDialog').close()");
    await resetEditorFixture();
    await setEditorSource(getClassesSource());
    await waitForRender();
    await executeExpression("document.getElementById('classesMenuBtn').click()");
}

async function setFirstRowInputValue(selector: string, value: string) {
    await executeExpression(`(() => { const input = document.querySelector('#classesList .classes-row ${selector}'); input.value = ${JSON.stringify(value)}; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await executeExpression("window.editorActionPromise");
}

function readSource() {
    return executeExpression<string>("codeBox.value");
}

async function assertChangingAFillColorWritesTheNewFill() {
    // Scenario: changing the fill picker of the first class rewrites that class's classDef line.
    await openClassesWindow();
    await setFirstRowInputValue(".classes-fill", "#123456");
    assert.ok((await readSource()).includes("classDef red fill:#123456,stroke:#000000"));
}

async function assertRenamingAClassToAnExistingNameShowsAnErrorAndWritesNothing() {
    // Scenario: renaming the first class to the name of the second class shows an error and keeps the source.
    await openClassesWindow();
    await setFirstRowInputValue(".classes-name", "blue");
    assert.equal(await executeExpression("document.getElementById('classesError').textContent"), 'Class "blue" already exists.');
    assert.equal(await readSource(), getClassesSource());
}

async function assertClickingDeleteRemovesTheClass() {
    // Scenario: clicking Delete on the red class removes its classDef line.
    await openClassesWindow();
    await executeExpression("document.querySelector('#classesList [data-class-name=\"red\"] .classes-delete').click()");
    await executeExpression("window.editorActionPromise");
    assert.ok((await readSource()).includes("%% classDef red"));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_changing_a_fill_color_in_the_classes_window_writes_the_new_fill", assertChangingAFillColorWritesTheNewFill);
    test("test_renaming_a_class_to_an_existing_name_shows_an_error_and_writes_nothing", assertRenamingAClassToAnExistingNameShowsAnErrorAndWritesNothing);
    test("test_clicking_delete_in_the_classes_window_removes_the_class", assertClickingDeleteRemovesTheClass);
}

if (import.meta.main) {
    main();
}
