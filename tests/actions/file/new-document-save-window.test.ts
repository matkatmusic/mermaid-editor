import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { clickNodeWithMouse } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// The save window of the system cannot be driven, so the page gets a stand-in that records each opening and each write.
const USER_CHOOSES_A_FILE = "return { name: 'chosen.mmd', createWritable: async () => ({ write: async (text) => fileWrites.push(text), close: async () => {} }) };";
const USER_CLOSES_THE_WINDOW = "throw new DOMException('closed with no choice', 'AbortError');";
const BROWSER_REFUSES_THE_WINDOW = "throw new DOMException('Must be handling a user gesture to show a file picker.', 'SecurityError');";

async function startNewDocument(userAnswer: string) {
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
    await executeAndWaitForRender(() => executeExpression("document.getElementById('newBtn').click()"));
    await clickNodeWithMouse("B_NEW");
}

async function assignClassToTheSelectedBlock(className: string) {
    await executeExpression("document.getElementById('classPickerBtn').click()");
    await executeExpression(`document.querySelector('#classPickerList [data-class-name="${className}"]').click()`);
    await executeExpression("window.editorActionPromise");
    await waitForRender();
}

test("test_an_edit_in_a_new_document_opens_the_save_window_after_the_edit_is_complete", async () => {
    await startNewDocument(USER_CHOOSES_A_FILE);
    await assignClassToTheSelectedBlock("Yes-path");
    // Step: one save window opened.
    const saveWindows = await executeExpression<{ source: string; selectedBlocks: number }[]>("saveWindows");
    assert.equal(saveWindows.length, 1);
    // Step: when it opened, the text held the edit and the block was selected.
    assert.match(saveWindows[0].source, /class B_NEW Yes-path/);
    assert.equal(saveWindows[0].selectedBlocks, 1);
    // Step: the chosen file holds the edit.
    assert.match(await executeExpression<string>("fileWrites.at(-1)"), /class B_NEW Yes-path/);
});

test("test_the_next_edit_saves_into_the_chosen_file_with_no_new_save_window", async () => {
    await startNewDocument(USER_CHOOSES_A_FILE);
    await assignClassToTheSelectedBlock("Yes-path");
    await assignClassToTheSelectedBlock("No-path");
    // Step: the second edit is in the chosen file.
    assert.match(await executeExpression<string>("fileWrites.at(-1)"), /class B_NEW No-path/);
    // Step: only the first edit opened a save window.
    assert.equal(await executeExpression("saveWindows.length"), 1);
});

test("test_a_save_window_that_the_browser_refuses_keeps_the_edit_and_the_next_edit_asks_again", async () => {
    await startNewDocument(BROWSER_REFUSES_THE_WINDOW);
    // Step: the edit ends with no error although the last click is too old for a save window.
    await assignClassToTheSelectedBlock("Yes-path");
    assert.match(await executeExpression<string>("codeBox.value"), /class B_NEW Yes-path/);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // Step: the next edit asks for the save window again.
    await assignClassToTheSelectedBlock("No-path");
    assert.equal(await executeExpression("saveWindows.length"), 2);
});

test("test_a_closed_save_window_keeps_the_edit_and_the_next_edit_asks_again", async () => {
    await startNewDocument(USER_CLOSES_THE_WINDOW);
    // Step: the edit ends with no error although the user chose no file.
    await assignClassToTheSelectedBlock("Yes-path");
    assert.match(await executeExpression<string>("codeBox.value"), /class B_NEW Yes-path/);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    // Step: the next edit opens the save window again.
    await assignClassToTheSelectedBlock("No-path");
    assert.equal(await executeExpression("saveWindows.length"), 2);
});
