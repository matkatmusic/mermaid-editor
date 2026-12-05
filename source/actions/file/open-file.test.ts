import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../../tests/cdp.ts";

registerBrowserHooks(import.meta.url);

const OPENED_SOURCE = "flowchart TD\n  B_OPENED[Opened]";

test("test_show_opened_file_makes_the_path_the_loaded_path_and_remembers_it_for_the_tab", async () => {
    // Scenario: showing an opened file makes its path the save target of the tab.
    await executeExpression(`renderOpenedFile('/tmp/open-file-probe.mmd', ${JSON.stringify(OPENED_SOURCE)})`);
    await waitForRender();
    // the state holds the path, has no loaded name, and the tab remembers the path for a reload.
    assert.equal(await executeExpression("state.loadedPath"), "/tmp/open-file-probe.mmd");
    assert.equal(await executeExpression("state.currentName"), null);
    assert.equal(await executeExpression("sessionStorage.getItem('tabOpenedFile')"), JSON.stringify({ path: "/tmp/open-file-probe.mmd" }));
});

test("test_show_opened_file_puts_the_text_in_an_editable_code_box_and_draws_the_diagram", async () => {
    // Scenario: showing an opened file shows its text and draws its diagram.
    await executeExpression(`renderOpenedFile('/tmp/open-file-probe.mmd', ${JSON.stringify(OPENED_SOURCE)})`);
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_OPENED-\"]')");
    // the code box holds a flowchart and can be edited.
    assert.ok((await executeExpression<string>("codeBox.value")).includes("B_OPENED[Opened]"));
    assert.equal(await executeExpression("codeBox.readOnly"), false);
});
