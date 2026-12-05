import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { assertEditorSourceIsSavedAndValid, executeEditorAction, getNodeIds, openEditorDrawer, resetEditorFixture, selectEditorNode } from "../../../tests/editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_an_edit_in_a_named_diagram_saves_the_code_box_text_to_the_server_file", async () => {
    // Scenario: a loaded diagram has a name, so the save sends the text to the server file of that name.
    await resetEditorFixture();
    const nodeIds = await getNodeIds();
    // an edit adds a block after the first block.
    await selectEditorNode(nodeIds[0]);
    await executeEditorAction("addBlockAfter");
    // the file on the server holds the edited text of the code box.
    await assertEditorSourceIsSavedAndValid();
});

test("test_an_edit_with_an_opened_file_handle_writes_the_code_box_text_to_that_handle", async () => {
    // Scenario: a diagram with an opened file handle saves its text into that handle with no dialog.
    await resetEditorFixture();
    const nodeIds = await getNodeIds();
    // the page gets a file handle that records each write.
    await executeExpression(`(() => {
        window.handleWrites = [];
        state.openedFileHandle = { name: 'handle.mmd', createWritable: async () => ({ write: async (text) => window.handleWrites.push(text), close: async () => {} }) };
    })()`);
    // an edit adds a block after the first block.
    await selectEditorNode(nodeIds[0]);
    await executeEditorAction("addBlockAfter");
    // the last write into the handle is the text of the code box.
    const codeBoxText = await executeExpression<string>("codeBox.value");
    assert.equal(await executeExpression("window.handleWrites.at(-1)"), codeBoxText);
    await executeExpression("state.openedFileHandle = null");
});

test("test_a_closed_save_window_in_a_new_document_keeps_no_file_handle", async () => {
    // Scenario: a new document has no save target, and the user closes the Save As window.
    await resetEditorFixture();
    const nodeIds = await getNodeIds();
    // the diagram has no name, no handle and no path, and the save window is closed by the user.
    await executeExpression(`(() => {
        window.saveWindowCount = 0;
        state.currentName = '';
        state.openedFileHandle = null;
        state.loadedPath = '';
        window.showSaveFilePicker = async () => { window.saveWindowCount++; throw new DOMException('closed with no choice', 'AbortError'); };
    })()`);
    // an edit asks for the save window once.
    await selectEditorNode(nodeIds[0]);
    await executeEditorAction("addBlockAfter");
    assert.equal(await executeExpression("window.saveWindowCount"), 1);
    // no handle is kept.
    assert.equal(await executeExpression("!!state.openedFileHandle"), false);
});
