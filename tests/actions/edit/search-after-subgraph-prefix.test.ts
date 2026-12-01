import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { searchState, typeSearch } from "../../search-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// The save of the first edit renames the subgraph "group" to "SG_group".
const SOURCE_WITH_NO_SUBGRAPH_PREFIX = `flowchart TD
  subgraph group [The group]
    B_One["One"]
  end
  classDef Question fill:#79d4fb,stroke:#000000`;

test("test_the_search_matches_after_an_edit_include_the_subgraph_prefix_that_the_save_adds", async () => {
    // Step: search for the id that the subgraph does not have yet.
    await resetEditorFixture();
    await setEditorSource(SOURCE_WITH_NO_SUBGRAPH_PREFIX);
    await selectEditorNode("B_One");
    await typeSearch("SG_group");
    // Step: make one edit, which saves and so adds the prefix.
    await executeExpression("document.getElementById('classPickerBtn').click()");
    await executeExpression(`document.querySelector('#classPickerList [data-class-name="Question"]').click()`);
    await executeExpression("window.editorActionPromise");
    await waitForRender();
    const counterAfterTheEdit = (await searchState()).counter;
    // Step: the counter after the edit is the counter of a new search for the same text.
    assert.match(await executeExpression<string>("codeBox.value"), /subgraph SG_group/);
    await typeSearch("SG_group");
    assert.equal(counterAfterTheEdit, (await searchState()).counter);
});
