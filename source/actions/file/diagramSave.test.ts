import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { assertEditorSourceIsSavedAndValid, executeEditorAction, getNodeIds, openEditorDrawer, resetEditorFixture, selectEditorNode } from "../../../tests/editor-helpers.ts";

async function test_an_edit_in_a_named_diagram_saves_the_code_box_text_to_the_server_file() {
    // Scenario: a named diagram saves its text to the server file of that name.
    await resetEditorFixture();
    const nodeIds = await getNodeIds();
    // an edit adds a block after the first block.
    await selectEditorNode(nodeIds[0]);
    await executeEditorAction("addBlockAfter");
    // the file on the server holds the edited text of the code box.
    await assertEditorSourceIsSavedAndValid();
}

async function test_an_edit_with_an_opened_file_handle_writes_the_code_box_text_to_that_handle() {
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
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_an_edit_in_a_named_diagram_saves_the_code_box_text_to_the_server_file", test_an_edit_in_a_named_diagram_saves_the_code_box_text_to_the_server_file);
    test("test_an_edit_with_an_opened_file_handle_writes_the_code_box_text_to_that_handle", test_an_edit_with_an_opened_file_handle_writes_the_code_box_text_to_that_handle);
}

if (import.meta.main) {
    main();
}
