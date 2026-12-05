import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { waitForExpression } from "../../../tests/cdp-waits.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { MOOD_SOURCE, openSourceAndSelect, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/node-rename-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_rename_node_updates_phone_ids_held_in_state", async () => {
    // Scenario: renaming a block also renames its id in the phone state fields.
    await openSourceAndSelect(MOOD_SOURCE, "B_END");
    // the phone start and clicked ids point at the block that will be renamed.  The focus id is not used here: a drawing clears a focus id that names a block, not a decision.
    await executeExpression("(() => { state.phoneStartNodeId = 'B_END'; state.phoneClickedNodeId = 'B_END'; })()");
    // rename the block.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    await waitForExpression("codeBox.value.includes('B_FINISH')");
    // both phone ids hold the new id.
    assert.equal(await executeExpression("state.phoneStartNodeId"), "B_FINISH");
    assert.equal(await executeExpression("state.phoneClickedNodeId"), "B_FINISH");
});

test("test_rename_decision_updates_the_phone_focus_id", async () => {
    // Scenario: renaming a decision also renames the phone focus id, which can name only a decision.
    await openSourceAndSelect(MOOD_SOURCE, "Q_MOOD");
    await executeExpression("state.phoneFocusNodeId = 'Q_MOOD'");
    // rename the decision.
    await dispatchNodeNameThenKeyPress("FEELING", KeyName.Enter);
    await waitForExpression("codeBox.value.includes('Q_FEELING')");
    // the phone focus id holds the new id.
    assert.equal(await executeExpression("state.phoneFocusNodeId"), "Q_FEELING");
});

test("test_rename_node_leaves_null_state_ids_null", async () => {
    // Scenario: renaming a block keeps an empty phone id empty.
    await openSourceAndSelect(MOOD_SOURCE, "B_END");
    // the phone click id is empty.
    await executeExpression("state.phoneClickedNodeId = null");
    // rename the block.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the phone click id is still empty.
    assert.equal(await executeExpression("state.phoneClickedNodeId"), null);
});
