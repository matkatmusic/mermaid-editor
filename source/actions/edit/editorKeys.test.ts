import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { waitForEditorAction } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { openThreeBlocks, readIsBlockDrawn, openThreeBlocksThenRemoveBlockB } from "../../../tests/actions/edit/historyButtonsHelpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../../tests/real-input.ts";

async function assertDeleteKeyRemovesTheSelectedNode() {
    // Scenario: Delete with one node selected removes that node from the diagram.
    await openThreeBlocksThenRemoveBlockB();
    assert.equal(await readIsBlockDrawn("B_B"), false);
    assert.equal(await readIsBlockDrawn("B_A"), true);
    assert.equal(await readIsBlockDrawn("B_C"), true);
}

async function assertCommandDeleteRemovesTheSelectedNode() {
    // Scenario: Command plus Delete also removes the selected node.
    await openThreeBlocks();
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Delete, Modifier.Meta);
    await waitForEditorAction();
    assert.equal(await readIsBlockDrawn("B_B"), false);
}

async function assertCommandZUndoesTheNodeRemoval() {
    // Scenario: Command plus Z after a removal draws the removed node again.
    await openThreeBlocksThenRemoveBlockB();
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    await waitForEditorAction();
    assert.equal(await readIsBlockDrawn("B_B"), true);
}

async function assertCommandShiftZRedoesTheNodeRemoval() {
    // Scenario: Command plus Shift plus Z after an undo removes the node again.
    await openThreeBlocksThenRemoveBlockB();
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    await waitForEditorAction();
    await dispatchKeyPress(KeyName.UpperZ, Modifier.Meta | Modifier.Shift);
    await waitForEditorAction();
    assert.equal(await readIsBlockDrawn("B_B"), false);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_delete_key_removes_the_selected_node", assertDeleteKeyRemovesTheSelectedNode);
    test("test_command_delete_removes_the_selected_node", assertCommandDeleteRemovesTheSelectedNode);
    test("test_command_z_undoes_the_node_removal", assertCommandZUndoesTheNodeRemoval);
    test("test_command_shift_z_redoes_the_node_removal", assertCommandShiftZRedoesTheNodeRemoval);
}

if (import.meta.main) {
    main();
}
