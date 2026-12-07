import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { executeExpression, waitForEditorAction } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { KeyName, Modifier, dispatchMouseClickOnNode } from "../../real-input.ts";
import { getAllArrows, getDiagramText, listLinesWithout, openDiagram, dispatchDeleteKeyPress, readBodyLines, readDrawnArrows, triggerDisconnectChildOnNode } from "./nodeRemovalHelpers.ts";

// Disabled: the inspector has no action buttons (task 188).
// test("test_the_two_remove_buttons_come_first_with_their_names", async () => {
//     await openDiagram();
//     await selectEditorNode("B_MIDDLE");
//     const buttons = await executeExpression(`[...document.querySelectorAll('#nodeInspectorButtonsRow button[data-action]')].slice(0, 2).map((button) => [button.dataset.action, button.title, button.getAttribute('aria-label')])`);
//     assert.deepEqual(buttons, [
//         ['remove', 'Connect Parent to Child and Delete Node', 'Connect Parent to Child and Delete Node'],
//         ['remove-disconnect-child', 'Disconnect Child and Delete Node', 'Disconnect Child and Delete Node'],
//     ]);
// });

function listArrowsExcept(removedArrow: string): string[] {
    const keptArrows: string[] = [];
    for (const arrow of getAllArrows()) {
        const isRemovedArrow = arrow === removedArrow;
        if (!isRemovedArrow)
            keptArrows.push(arrow);
    }
    return keptArrows;
}

function listArrowsNotTouching(removedId: string): string[] {
    const keptArrows: string[] = [];
    for (const arrow of getAllArrows()) {
        const touchesRemovedId = arrow.includes(removedId);
        if (!touchesRemovedId)
            keptArrows.push(arrow);
    }
    return keptArrows;
}

async function assertDisconnectOfChainBlockKeepsOtherArrow() {
    await openDiagram();
    await triggerDisconnectChildOnNode("B_TOP");
    assert.deepEqual(await readDrawnArrows(), listArrowsExcept('B_TOP>B_MIDDLE'));
}

async function assertDisconnectOfMiddleBlockAddsNoArrowToChild() {
    await openDiagram();
    await triggerDisconnectChildOnNode("B_MIDDLE");
    assert.deepEqual(await readBodyLines(), listLinesWithout('  B_MIDDLE["Middle"]', '  B_TOP --> B_MIDDLE --> B_END'));
    assert.deepEqual(await readDrawnArrows(), listArrowsNotTouching('B_MIDDLE'));
}

async function assertDisconnectOfDecisionKeepsBlocksAfterChoices() {
    await openDiagram();
    await triggerDisconnectChildOnNode("Q_ASK");
    assert.deepEqual(await readBodyLines(), listLinesWithout(
        '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_END --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO', '  Q_CHOICE_ASK_YES --> B_AFTER_YES', '  Q_CHOICE_ASK_NO -- "later" --> B_AFTER_NO',
    ));
    assert.deepEqual(await readDrawnArrows(), ['B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
}

async function assertOneUndoBringsBackTextAfterDisconnect() {
    await openDiagram();
    await triggerDisconnectChildOnNode("Q_ASK");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
    assert.deepEqual(await readDrawnArrows(), getAllArrows());
}

async function assertCommandDeleteRemovesEverySelectedBlockWithOneUndoStep() {
    await openDiagram();
    await dispatchMouseClickOnNode("B_AFTER_YES");
    await dispatchMouseClickOnNode("B_AFTER_NO", Modifier.Meta);
    await dispatchDeleteKeyPress(KeyName.Delete, Modifier.Meta);
    assert.deepEqual(await executeExpression("['B_AFTER_YES', 'B_AFTER_NO'].filter((id) => getEditorGraph().nodes.has(id))"), []);
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
}

async function assertCommandDeleteInTextBoxRemovesNoBlock() {
    await openDiagram();
    await dispatchMouseClickOnNode("B_MIDDLE");
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await dispatchDeleteKeyPress(KeyName.Delete, Modifier.Meta);
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
}

type DeleteKeyName = typeof KeyName.Delete | typeof KeyName.Backspace;

function registerModifierKeyDisconnectTest(key: DeleteKeyName, modifierName: string, modifier: number) {
    async function assertModifierKeyDisconnectsSelectedBlock() {
        await openDiagram();
        await dispatchMouseClickOnNode("B_MIDDLE");
        await dispatchDeleteKeyPress(key, modifier);
        assert.deepEqual(await readDrawnArrows(), listArrowsNotTouching('B_MIDDLE'));
    }
    test(`test_${modifierName}_${key}_in_the_diagram_view_disconnects_the_selected_block`, assertModifierKeyDisconnectsSelectedBlock);
}

function registerKeyAloneConnectTest(key: DeleteKeyName) {
    async function assertKeyAloneConnectsParentToChild() {
        await openDiagram();
        await dispatchMouseClickOnNode("B_MIDDLE");
        await dispatchDeleteKeyPress(key, Modifier.None);
        const expectedArrows = [...listArrowsNotTouching('B_MIDDLE'), 'B_TOP>B_END'];
        assert.deepEqual(await readDrawnArrows(), expectedArrows.sort());
    }
    test(`test_${key}_alone_in_the_diagram_view_connects_the_parent_to_the_child`, assertKeyAloneConnectsParentToChild);
}

function registerDeleteKeyTests() {
    for (const key of [KeyName.Delete, KeyName.Backspace] as const) {
        // Ctrl is the command key only on Windows and Linux: platform-command-key.test.ts proves that case.
        // for (const [modifierName, modifier] of [["command", Modifier.Meta], ["control", Modifier.Control]] as const) {
        for (const [modifierName, modifier] of [["command", Modifier.Meta]] as const) {
            registerModifierKeyDisconnectTest(key, modifierName, modifier);
        }
        registerKeyAloneConnectTest(key);
    }
}

function registerNodeRemovalDisconnectTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_disconnect_of_a_block_on_a_chain_line_keeps_the_other_arrow_of_the_line", assertDisconnectOfChainBlockKeepsOtherArrow);
    test("test_disconnect_of_a_middle_block_removes_its_lines_and_adds_no_arrow_to_its_child", assertDisconnectOfMiddleBlockAddsNoArrowToChild);
    test("test_disconnect_of_a_decision_removes_its_choices_and_keeps_the_blocks_after_them", assertDisconnectOfDecisionKeepsBlocksAfterChoices);
    test("test_one_undo_brings_back_the_text_after_a_disconnect", assertOneUndoBringsBackTextAfterDisconnect);
    registerDeleteKeyTests();
    test("test_command_delete_removes_every_selected_block_with_one_undo_step", assertCommandDeleteRemovesEverySelectedBlockWithOneUndoStep);
    test("test_command_delete_in_a_text_box_removes_no_block", assertCommandDeleteInTextBoxRemovesNoBlock);
}

describe("node removal disconnect", registerNodeRemovalDisconnectTests);
