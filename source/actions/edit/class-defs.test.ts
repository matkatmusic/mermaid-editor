import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { fillClassEditor, openClassPickerNew } from "../../../tests/classHelpers.ts";

function getClassedSource() {
    return 'flowchart TD\n  B_ONE["One"]\n  classDef mine fill:#ff0000,stroke:#000000\n  class B_ONE mine';
}

async function openClassesDialog() {
    await executeExpression("document.getElementById('classesMenuBtn').click()");
}

async function closeClassesDialog() {
    await executeExpression("document.getElementById('classesCloseBtn').click()");
}

async function setClassRowInput(selector: string, value: string) {
    await executeExpression(`(() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        input.value = ${JSON.stringify(value)};
        input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await executeExpression("window.editorActionPromise");
}

async function assertCreateClassAndSetNodeClassWriteClassdefAndClassLines() {
    // Scenario: creating a class from the picker adds a classDef line and assigns it to the selected block.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_ONE["One"]');
    // click block B_ONE, then create a new class from its class picker.
    await dispatchNodeClick('B_ONE');
    await openClassPickerNew();
    await fillClassEditor('fresh', '#123456', '#000000');
    await executeExpression("document.getElementById('classEditorCreateBtn').click()");
    await executeExpression("window.editorActionPromise");
    // the source has the classDef line and the class line for B_ONE.
    const source = await executeExpression<string>("codeBox.value");
    assert.match(source, /classDef fresh fill:#123456,stroke:#000000/);
    assert.match(source, /class B_ONE fresh/);
}

async function assertSetClassColorsRewritesTheFillOfTheClassdefLine() {
    // Scenario: changing the fill colour in the classes dialog rewrites the classDef line.
    await resetEditorFixture();
    await setEditorSource(getClassedSource());
    await openClassesDialog();
    // change the fill of the class row to blue.
    await setClassRowInput('.classes-row .classes-fill', '#0000ff');
    // the classDef line has the new fill and keeps the stroke.
    const source = await executeExpression<string>("codeBox.value");
    assert.match(source, /classDef mine fill:#0000ff,stroke:#000000/);
    await closeClassesDialog();
}

async function assertRenameClassRewritesTheClassdefAndClassLines() {
    // Scenario: renaming a class in the classes dialog renames it in the classDef line and the class line.
    await resetEditorFixture();
    await setEditorSource(getClassedSource());
    await openClassesDialog();
    // type a new name into the class row.
    await setClassRowInput('.classes-row .classes-name', 'renamed');
    // both lines use the new name.
    const source = await executeExpression<string>("codeBox.value");
    assert.match(source, /classDef renamed fill:#ff0000,stroke:#000000/);
    assert.match(source, /class B_ONE renamed/);
    await closeClassesDialog();
}

async function assertRemoveClassCommentsOutTheClassdefLine() {
    // Scenario: deleting a class in the classes dialog comments out its classDef line.
    await resetEditorFixture();
    await setEditorSource(getClassedSource());
    await openClassesDialog();
    // click the delete button of the class row.
    await executeExpression("document.querySelector('.classes-row .classes-delete').click()");
    await executeExpression("window.editorActionPromise");
    // the classDef line is commented out.
    const source = await executeExpression<string>("codeBox.value");
    assert.match(source, /%% classDef mine fill:#ff0000,stroke:#000000/);
    await closeClassesDialog();
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_create_class_and_set_node_class_write_classdef_and_class_lines", assertCreateClassAndSetNodeClassWriteClassdefAndClassLines);
    test("test_set_class_colors_rewrites_the_fill_of_the_classdef_line", assertSetClassColorsRewritesTheFillOfTheClassdefLine);
    test("test_rename_class_rewrites_the_classdef_and_class_lines", assertRenameClassRewritesTheClassdefAndClassLines);
    test("test_remove_class_comments_out_the_classdef_line", assertRemoveClassCommentsOutTheClassdefLine);
}

if (import.meta.main) {
    main();
}
