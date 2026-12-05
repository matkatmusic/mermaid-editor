import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../../tests/cdp.ts";

registerBrowserHooks(import.meta.url);

test("test_load_diagram_sets_the_current_name_and_the_tab_opened_file", async () => {
    // Scenario: loading a file by name makes it the current file of the tab.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
    // the state holds the loaded name and the tab remembers it for a reload.
    assert.equal(await executeExpression("state.currentName"), "accountability.mmd");
    assert.equal(await executeExpression("sessionStorage.getItem('tabOpenedFile')"), JSON.stringify({ name: "accountability.mmd" }));
});

test("test_load_diagram_puts_the_file_text_in_the_code_box_and_the_full_path_in_the_header", async () => {
    // Scenario: loading a file shows its text and its full path.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForExpression("document.getElementById('currentFileName').title.endsWith('/accountability.mmd')");
    // the code box holds a flowchart and can be edited.
    assert.ok((await executeExpression<string>("codeBox.value")).startsWith("flowchart"));
    assert.equal(await executeExpression("codeBox.readOnly"), false);
});
