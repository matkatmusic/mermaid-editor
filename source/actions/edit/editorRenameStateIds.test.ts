import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { waitForExpression } from "../../../tests/cdpWaits.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { getMoodSource, openSourceAndSelect, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/nodeRenameHelpers.ts";

async function test_rename_node_updates_phone_ids_held_in_state() {
    // Scenario: renaming a block also renames its id in the phone state fields.
    await openSourceAndSelect(getMoodSource(), "B_END");
    // the phone start and clicked ids point at the block that will be renamed.
    // the focus id is not used here: a drawing clears a focus id that names a block.
    await executeExpression("(() => { state.phoneStartNodeId = 'B_END'; state.phoneClickedNodeId = 'B_END'; })()");
    // rename the block.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    await waitForExpression("codeBox.value.includes('B_FINISH')");
    // both phone ids hold the new id.
    assert.equal(await executeExpression("state.phoneStartNodeId"), "B_FINISH");
    assert.equal(await executeExpression("state.phoneClickedNodeId"), "B_FINISH");
}

async function test_rename_decision_updates_the_phone_focus_id() {
    // Scenario: renaming a decision also renames the phone focus id, which can name only a decision.
    await openSourceAndSelect(getMoodSource(), "Q_MOOD");
    await executeExpression("state.phoneFocusNodeId = 'Q_MOOD'");
    // rename the decision.
    await dispatchNodeNameThenKeyPress("FEELING", KeyName.Enter);
    await waitForExpression("codeBox.value.includes('Q_FEELING')");
    // the phone focus id holds the new id.
    assert.equal(await executeExpression("state.phoneFocusNodeId"), "Q_FEELING");
}

async function test_rename_node_leaves_null_state_ids_null() {
    // Scenario: renaming a block keeps an empty phone id empty.
    await openSourceAndSelect(getMoodSource(), "B_END");
    // the phone click id is empty.
    await executeExpression("state.phoneClickedNodeId = null");
    // rename the block.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the phone click id is still empty.
    assert.equal(await executeExpression("state.phoneClickedNodeId"), null);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_rename_node_updates_phone_ids_held_in_state", test_rename_node_updates_phone_ids_held_in_state);
    test("test_rename_decision_updates_the_phone_focus_id", test_rename_decision_updates_the_phone_focus_id);
    test("test_rename_node_leaves_null_state_ids_null", test_rename_node_leaves_null_state_ids_null);
}

if (import.meta.main) {
    main();
}
