import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browserHarness.ts";
import { executeExpression, waitForEditorAction } from "../../../tests/cdp.ts";
import { loadSourceIntoEditor } from "../../../tests/views/main-diagram/actionMenuSourceHelpers.ts";
import { openEditorDrawer } from "../../../tests/editorHelpers.ts";
import { openThreeBlocks, readIsBlockDrawn, openThreeBlocksThenRemoveBlockB } from "../../../tests/actions/edit/historyButtonsHelpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../../tests/realInput.ts";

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

const RULE_REASON = "action would produce an invalid diagram: Decision --> Block. Violated Rule: A Choice block must always follow a Decision block";

// Without Q_B, the arrow would run from the decision Q_A straight to the block B_END.
function getDecisionChainSource(): string {
    return [
        "flowchart TD",
        '  Q_A{"A?"}',
        '  Q_B{"B?"}',
        '  Q_CHOICE_B_Y["yes"]',
        '  B_END["End"]',
        '  B_OTHER["Other"]',
        "  Q_A --> Q_B",
        "  Q_B --> Q_CHOICE_B_Y",
        "  Q_CHOICE_B_Y --> B_END",
    ].join("\n");
}

async function pressDeleteAndAssertRefusal() {
    const sourceBefore = await executeExpression("codeBox.value");
    // An earlier test can leave the same sentence in the notice.
    await executeExpression("document.getElementById('inspectorNotice').textContent = ''; document.getElementById('inspectorNotice').hidden = true");
    await dispatchKeyPress(KeyName.Delete);
    await waitForEditorAction();
    assert.equal(await executeExpression("codeBox.value"), sourceBefore);
    assert.equal(await executeExpression("document.getElementById('inspectorNotice').textContent"), RULE_REASON);
    assert.equal(await executeExpression("document.getElementById('inspectorNotice').offsetHeight > 0"), true);
    assert.equal(await executeExpression("document.body.innerText.includes('Invalid diagram')"), false);
}

async function assertDeleteKeyRefusesAResultThatBreaksTheRule() {
    // Scenario: Delete on a decision between a decision and a choice changes nothing and keeps the selection.
    await loadSourceIntoEditor(getDecisionChainSource());
    await dispatchMouseClickOnNode("Q_B");
    await pressDeleteAndAssertRefusal();
    assert.equal(await executeExpression("state.selectedEditorNodeId"), "Q_B");
}

async function assertDeleteKeyRefusesAMultiSelectThatBreaksTheRule() {
    // Scenario: the same Delete with two blocks selected changes nothing and keeps both selected.
    await loadSourceIntoEditor(getDecisionChainSource());
    await dispatchMouseClickOnNode("Q_B");
    await dispatchMouseClickOnNode("B_OTHER", Modifier.Meta);
    await pressDeleteAndAssertRefusal();
    assert.deepEqual(await executeExpression("[...state.multiSelectedNodeIds]"), ["Q_B", "B_OTHER"]);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_delete_key_refuses_a_result_that_breaks_the_rule", assertDeleteKeyRefusesAResultThatBreaksTheRule);
    test("test_delete_key_refuses_a_multi_select_that_breaks_the_rule", assertDeleteKeyRefusesAMultiSelectThatBreaksTheRule);
    test("test_delete_key_removes_the_selected_node", assertDeleteKeyRemovesTheSelectedNode);
    test("test_command_delete_removes_the_selected_node", assertCommandDeleteRemovesTheSelectedNode);
    test("test_command_z_undoes_the_node_removal", assertCommandZUndoesTheNodeRemoval);
    test("test_command_shift_z_redoes_the_node_removal", assertCommandShiftZRedoesTheNodeRemoval);
}

if (import.meta.main) {
    main();
}
