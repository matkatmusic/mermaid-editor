import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSourceLines, selectNodeAndFocusBox, SOURCE } from "./node-text-line-breaks-helpers.ts";

async function assertSelectNodeAndFocusBoxLoadsSourceAndFocusesTheBox() {
    // Step: select node B_A and focus the node text box.
    await selectNodeAndFocusBox("B_A", "nodeTextInput");
    // Step: the code box starts with the helper source, split into lines; the saved-data lines follow it.
    const sourceLines = SOURCE.split("\n");
    assert.deepEqual((await getSourceLines()).slice(0, sourceLines.length), sourceLines);
    // Step: the node text box has focus.
    assert.equal(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_select_node_and_focus_box_loads_source_and_focuses_the_box", assertSelectNodeAndFocusBoxLoadsSourceAndFocusesTheBox);
}

if (import.meta.main) {
    main();
}
