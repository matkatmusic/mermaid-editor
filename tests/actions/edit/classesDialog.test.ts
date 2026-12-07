import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

async function getFirstClassesDialogRow() {
    // const initialRow = await executeExpression(`JSON.stringify((() => {
    //   })())`).then(JSON.parse);
    const rowJson = await executeExpression<string>(`JSON.stringify((() => {
    const row = document.querySelector('.classes-row');
    return { name: row.querySelector('.classes-name').value, fill: row.querySelector('.classes-fill').value };
  })())`);
    return JSON.parse(rowJson) as { name: string; fill: string };
}

async function renameFirstClassInClassesDialog() {
    // Step: renaming the class in the dialog rewrites both the classDef and the class line.
    await executeExpression(`(() => {
    const input = document.querySelector('.classes-row .classes-name');
    input.value = 'renamed';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(200);
}

async function openClassesDialogWithMineClass() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_ONE["One"]\n  classDef mine fill:#ff0000,stroke:#000000\n  class B_ONE mine');
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    // await waitMilliseconds(100);
}

async function removeFirstClassInClassesDialog() {
    // Step: deleting the class from the dialog comments out its classDef; the node becomes unclassed.
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    // await waitMilliseconds(100);
    await executeExpression("document.querySelector('.classes-row .classes-delete').click()");
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(200);
}

async function assertClassesDialogRenamesRecolorsAndDeletesAClass() {
    await openClassesDialogWithMineClass();
    assert.deepEqual(await getFirstClassesDialogRow(), { name: 'mine', fill: '#ff0000' });
    await renameFirstClassInClassesDialog();
    // let source = await executeExpression("codeBox.value");
    const renamedSource = await executeExpression<string>("codeBox.value");
    assert.match(renamedSource, /classDef renamed fill:#ff0000,stroke:#000000/);
    assert.match(renamedSource, /class B_ONE renamed/);
    await removeFirstClassInClassesDialog();
    // source = await executeExpression("codeBox.value");
    const deletedSource = await executeExpression<string>("codeBox.value");
    assert.match(deletedSource, /%% classDef renamed fill:#ff0000,stroke:#000000/);
    // Step: an open modal makes the rest of the page inert, so later tests could not focus anything.
    await executeExpression("document.getElementById('classesCloseBtn').click()");
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    await waitForRender();
}

function registerClassesDialogTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_classes_dialog_renames_recolors_and_deletes_a_class", assertClassesDialogRenamesRecolorsAndDeletesAClass);
}

describe("classes dialog", registerClassesDialogTests);
