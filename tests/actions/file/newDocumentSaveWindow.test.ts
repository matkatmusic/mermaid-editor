import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";

// The system save window cannot be driven, so the page gets a stand-in that records each opening and write.
function getUserChoosesAFileAnswer() {
    return "return { name: 'chosen.mmd', createWritable: async () => ({ write: async (text) => fileWrites.push(text), close: async () => {} }) };";
}

function getUserClosesTheWindowAnswer() {
    return "throw new DOMException('closed with no choice', 'AbortError');";
}

function getBrowserRefusesTheWindowAnswer() {
    return "throw new DOMException('Must be handling a user gesture to show a file picker.', 'SecurityError');";
}

async function openNewDocumentWithSaveAnswer(userAnswer: string) {
    await resetEditorFixture();
    await executeExpression(`(() => {
        window.confirm = () => true;
        window.saveWindows = [];
        window.fileWrites = [];
        window.showSaveFilePicker = async () => {
            saveWindows.push({ source: codeBox.value, selectedBlocks: document.querySelectorAll('#diagram .editor-selected').length });
            ${userAnswer}
        };
    })()`);
    await executeAndWaitForRender(triggerNewButton);
    await dispatchMouseClickOnNode("B_NEW");
}

async function triggerNewButton() {
    return executeExpression("document.getElementById('newBtn').click()");
}

async function applyClassToTheSelectedBlock(className: string) {
    await executeExpression("document.getElementById('classPickerBtn').click()");
    await executeExpression(`document.querySelector('#classPickerList [data-class-name="${className}"]').click()`);
    await executeExpression("window.editorActionPromise");
    await waitForRender();
}

async function assertAnEditInANewDocumentOpensTheSaveWindowAfterTheEditIsComplete() {
    await openNewDocumentWithSaveAnswer(getUserChoosesAFileAnswer());
    await applyClassToTheSelectedBlock("Yes-path");
    // Step: one save window opened.
    const saveWindows = await executeExpression<{ source: string; selectedBlocks: number }[]>("saveWindows");
    assert.equal(saveWindows.length, 1);
    // Step: when it opened, the text held the edit and the block was selected.
    assert.match(saveWindows[0].source, /class B_NEW Yes-path/);
    assert.equal(saveWindows[0].selectedBlocks, 1);
    // Step: the chosen file holds the edit.
    assert.match(await executeExpression<string>("fileWrites.at(-1)"), /class B_NEW Yes-path/);
}

async function assertTheNextEditSavesIntoTheChosenFileWithNoNewSaveWindow() {
    await openNewDocumentWithSaveAnswer(getUserChoosesAFileAnswer());
    await applyClassToTheSelectedBlock("Yes-path");
    await applyClassToTheSelectedBlock("No-path");
    // Step: the second edit is in the chosen file.
    assert.match(await executeExpression<string>("fileWrites.at(-1)"), /class B_NEW No-path/);
    // Step: only the first edit opened a save window.
    assert.equal(await executeExpression("saveWindows.length"), 1);
}

async function assertASaveWindowThatTheBrowserRefusesKeepsTheEditAndTheNextEditAsksAgain() {
    await openNewDocumentWithSaveAnswer(getBrowserRefusesTheWindowAnswer());
    // Step: the edit ends with no error although the last click is too old for a save window.
    await applyClassToTheSelectedBlock("Yes-path");
    assert.match(await executeExpression<string>("codeBox.value"), /class B_NEW Yes-path/);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // Step: the next edit asks for the save window again.
    await applyClassToTheSelectedBlock("No-path");
    assert.equal(await executeExpression("saveWindows.length"), 2);
}

async function assertAClosedSaveWindowKeepsTheEditAndTheNextEditAsksAgain() {
    await openNewDocumentWithSaveAnswer(getUserClosesTheWindowAnswer());
    // Step: the edit ends with no error although the user chose no file.
    await applyClassToTheSelectedBlock("Yes-path");
    assert.match(await executeExpression<string>("codeBox.value"), /class B_NEW Yes-path/);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // Step: the next edit opens the save window again.
    await applyClassToTheSelectedBlock("No-path");
    assert.equal(await executeExpression("saveWindows.length"), 2);
}

function registerNewDocumentSaveWindowTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_an_edit_in_a_new_document_opens_the_save_window_after_the_edit_is_complete", assertAnEditInANewDocumentOpensTheSaveWindowAfterTheEditIsComplete);
    test("test_the_next_edit_saves_into_the_chosen_file_with_no_new_save_window", assertTheNextEditSavesIntoTheChosenFileWithNoNewSaveWindow);
    test("test_a_save_window_that_the_browser_refuses_keeps_the_edit_and_the_next_edit_asks_again", assertASaveWindowThatTheBrowserRefusesKeepsTheEditAndTheNextEditAsksAgain);
    test("test_a_closed_save_window_keeps_the_edit_and_the_next_edit_asks_again", assertAClosedSaveWindowKeepsTheEditAndTheNextEditAsksAgain);
}

describe("new document save window", registerNewDocumentSaveWindowTests);
