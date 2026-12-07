import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../../tests/cdp.ts";

async function test_canceling_the_folder_picker_writes_nothing_and_keeps_no_folder() {
    // Scenario: Write chosen path on an opened file asks for the folder, and a cancel writes nothing.
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
    // the diagram counts as an opened file, and the folder picker is canceled by the user.
    await executeExpression("state.currentName = null; state.loadedPath = '/tmp/path-write-probe.mmd'; state.pathFolderHandle = null");
    await executeExpression("window.pickerCallCount = 0; window.showDirectoryPicker = async () => { window.pickerCallCount += 1; throw new DOMException('canceled', 'AbortError'); }");
    await executeExpression("document.getElementById('status').textContent = ''");
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    // the picker was asked once, no folder is kept, and no file was reported as written.
    await waitForExpression("window.pickerCallCount === 1");
    assert.equal(await executeExpression("state.pathFolderHandle"), null);
    assert.equal(await executeExpression("document.getElementById('status').textContent"), "");
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_canceling_the_folder_picker_writes_nothing_and_keeps_no_folder", test_canceling_the_folder_picker_writes_nothing_and_keeps_no_folder);
}

if (import.meta.main) {
    main();
}
