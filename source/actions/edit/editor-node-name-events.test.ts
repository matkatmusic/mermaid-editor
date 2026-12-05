import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { countWholeWord, MOOD_SOURCE, openSourceAndSelect, readSource, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/node-rename-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_enter_in_node_name_box_renames_the_selected_node", async () => {
    // Scenario: pressing Enter in the Node Name box renames the selected block everywhere.
    await openSourceAndSelect(MOOD_SOURCE, "B_END");
    // type a new name and press Enter.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the old id is gone from the source and the new id is in it.
    const source = await readSource();
    assert.equal(countWholeWord(source, "B_END"), 0);
    assert.ok(countWholeWord(source, "B_FINISH") > 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_FINISH");
});
