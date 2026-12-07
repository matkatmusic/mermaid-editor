import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { KeyName } from "../../real-input.ts";
import { getMoodSource, openSourceAndSelect, readCheck, readSource, dispatchNodeNameThenKeyPress } from "./nodeRenameHelpers.ts";

async function assertRenameRejected(typedName: string, expectedCheck: string, source: string = getMoodSource()) {
    await openSourceAndSelect(source, "Q_MOOD");
    const before = await readSource();
    const historyBefore = await executeExpression("editorHistory.length");
    await dispatchNodeNameThenKeyPress(typedName, KeyName.Tab);
    assert.equal(await readSource(), before);
    assert.equal(await executeExpression("editorHistory.length"), historyBefore);
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "MOOD");
    assert.equal(await executeExpression("selectedEditorNodeId"), "Q_MOOD");
    assert.equal(await readCheck(), expectedCheck);
}

async function assertEmptyNameIsRejected() {
    await assertRenameRejected("", "error: node name cannot be empty");
}

async function assertIllegalCharactersAreRejected() {
    await assertRenameRejected("MO-O.D", "error: node names cannot contain -, .");
}

async function assertUsedNameIsRejected() {
    await assertRenameRejected("MOODY", "error: Q_MOODY is already used");
}

async function assertUsedCascadeNameIsRejected() {
    await assertRenameRejected("ZED", "error: The identifier Q_CHOICE_ZED_GOOD is already used.", getMoodSource().replaceAll("Q_CHOICE_MOODY_NO", "Q_CHOICE_ZED_GOOD"));
}

function registerRenameRejectedTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_rename_to_an_empty_name_is_rejected_and_the_error_stays", assertEmptyNameIsRejected);
    test("test_rename_with_illegal_characters_is_rejected_and_the_error_stays", assertIllegalCharactersAreRejected);
    test("test_rename_to_a_name_already_used_is_rejected", assertUsedNameIsRejected);
    test("test_rename_whose_choice_cascade_would_use_a_name_already_used_is_rejected", assertUsedCascadeNameIsRejected);
}

describe("node rename rejected", registerRenameRejectedTests);
