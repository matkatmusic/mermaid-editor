import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { countWholeWord, getMoodSource, openSourceAndSelect, readSource, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/nodeRenameHelpers.ts";

async function assertEnterInNodeNameBoxRenamesTheSelectedNode() {
    // Scenario: pressing Enter in the Node Name box renames the selected block everywhere.
    await openSourceAndSelect(getMoodSource(), "B_END");
    // type a new name and press Enter.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the old id is gone from the source and the new id is in it.
    const source = await readSource();
    assert.equal(countWholeWord(source, "B_END"), 0);
    assert.ok(countWholeWord(source, "B_FINISH") > 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_FINISH");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_enter_in_node_name_box_renames_the_selected_node", assertEnterInNodeNameBoxRenamesTheSelectedNode);
}

if (import.meta.main) {
    main();
}
