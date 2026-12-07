import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { executeEditorAction, getNodeIds, openEditorDrawer, resetEditorFixture, selectEditorNode } from "../../../tests/editor-helpers.ts";

async function test_a_closed_save_window_in_a_new_document_keeps_no_file_handle() {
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
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_closed_save_window_in_a_new_document_keeps_no_file_handle", test_a_closed_save_window_in_a_new_document_keeps_no_file_handle);
}

if (import.meta.main) {
    main();
}
