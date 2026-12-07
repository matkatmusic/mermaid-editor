import { test } from "node:test";
import assert from "node:assert/strict";
import { executeExpression, waitForEditorAction } from "../../cdp.ts";
import { openEditorDrawer, selectEditorNode } from "../../editor-helpers.ts";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { KeyName, Modifier, dispatchMouseClickOnNode } from "../../real-input.ts";
import { getAllArrows, getDiagramText, openDiagram, dispatchDeleteKeyPress, readBodyLines, readDrawnArrows, readMenuRemoveTexts, removeChoiceByButton } from "./nodeRemovalHelpers.ts";

// const CHOICE_REFUSAL = 'Use "Remove choices" on the decision to remove a choice.';
// const CHOICE_REFUSAL = 'Select one choice to use "Remove choice", or use "Remove choices" on the decision.';

// test("test_the_two_remove_buttons_are_disabled_for_a_selected_choice", async () => {
//     await openDiagram();
//     await selectEditorNode("Q_CHOICE_ASK_NO");
//     const buttons = await executeExpression(`[...document.querySelectorAll('#nodeInspectorButtonsRow button[data-action^="remove"]')].map((button) => [button.disabled, button.title])`);
//     assert.deepEqual(buttons, [[true, CHOICE_REFUSAL], [true, CHOICE_REFUSAL]]);
// });

async function assertSelectedChoiceShowsOnlyTheRemoveChoiceItem() {
    await openDiagram();
    await selectEditorNode("Q_CHOICE_ASK_NO");
    assert.deepEqual(await readMenuRemoveTexts(), ["Remove Choice"]);
}

async function assertSelectedStaticBlockShowsNoRemoveChoiceItem() {
    await openDiagram();
    await selectEditorNode("B_MIDDLE");
    assert.deepEqual(await readMenuRemoveTexts(), ["Remove and disconnect", "Remove & delink"]);
}

async function assertRemoveChoiceRemovesOnlyTheChoiceAndItsArrows() {
    await openDiagram();
    await removeChoiceByButton("Q_CHOICE_ASK_NO");
    const expectedArrows: string[] = [];
    for (const arrow of getAllArrows()) {
        const arrowTouchesRemovedChoice = arrow.includes('Q_CHOICE_ASK_NO');
        if (!arrowTouchesRemovedChoice)
            expectedArrows.push(arrow);
    }
    assert.deepEqual(await readDrawnArrows(), expectedArrows);
    assert.equal(await executeExpression("getEditorGraph().nodes.has('B_AFTER_NO')"), true);
}

async function assertRemoveChoiceIsOneUndoStep() {
    await openDiagram();
    await removeChoiceByButton("Q_CHOICE_ASK_NO");
    assert.equal(await executeExpression("getEditorGraph().nodes.has('Q_CHOICE_ASK_NO')"), false);
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
}

async function assertMultipleNodeRemoveItemsAreHiddenWhenAChoiceIsSelected() {
    await openDiagram();
    await dispatchMouseClickOnNode("B_MIDDLE");
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_NO", Modifier.Meta);
    assert.deepEqual(await readMenuRemoveTexts(), []);
}

async function assertMultipleNodeRemoveItemsShowAgainWithoutAChoice() {
    await openDiagram();
    await dispatchMouseClickOnNode("B_MIDDLE");
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_NO", Modifier.Meta);
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_NO", Modifier.Meta);
    await dispatchMouseClickOnNode("B_END", Modifier.Meta);
    assert.deepEqual(await readMenuRemoveTexts(), ["Remove and disconnect", "Remove & delink"]);
}

async function assertDeleteKeyOnAChoiceChangesNoText(modifier: number) {
    await openDiagram();
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_NO");
    await dispatchDeleteKeyPress(KeyName.Delete, modifier);
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
}

async function assertDeleteKeyOnABlockAndAChoiceChangesNoText(modifier: number) {
    await openDiagram();
    await dispatchMouseClickOnNode("B_MIDDLE");
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_NO", Modifier.Meta);
    await dispatchDeleteKeyPress(KeyName.Delete, modifier);
    assert.deepEqual(await readBodyLines(), getDiagramText().split('\n'));
}

function assertDeleteOnAChoiceChangesNoText() {
    return assertDeleteKeyOnAChoiceChangesNoText(Modifier.None);
}

function assertCommandDeleteOnAChoiceChangesNoText() {
    return assertDeleteKeyOnAChoiceChangesNoText(Modifier.Meta);
}

function assertDeleteOnABlockAndAChoiceChangesNoText() {
    return assertDeleteKeyOnABlockAndAChoiceChangesNoText(Modifier.None);
}

function assertCommandDeleteOnABlockAndAChoiceChangesNoText() {
    return assertDeleteKeyOnABlockAndAChoiceChangesNoText(Modifier.Meta);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);

    test("test_a_selected_choice_shows_only_the_remove_choice_item_to_remove_it", assertSelectedChoiceShowsOnlyTheRemoveChoiceItem);
    test("test_a_selected_static_block_shows_no_remove_choice_item", assertSelectedStaticBlockShowsNoRemoveChoiceItem);
    test("test_remove_choice_removes_only_the_choice_and_its_arrows", assertRemoveChoiceRemovesOnlyTheChoiceAndItsArrows);
    test("test_remove_choice_is_one_undo_step", assertRemoveChoiceIsOneUndoStep);
    test("test_the_two_multiple_node_remove_items_are_hidden_when_a_choice_is_selected", assertMultipleNodeRemoveItemsAreHiddenWhenAChoiceIsSelected);
    test("test_the_two_multiple_node_remove_items_show_again_without_a_choice", assertMultipleNodeRemoveItemsShowAgainWithoutAChoice);
    test("test_delete_on_a_choice_changes_no_text", assertDeleteOnAChoiceChangesNoText);
    test("test_delete_on_a_block_and_a_choice_changes_no_text", assertDeleteOnABlockAndAChoiceChangesNoText);
    test("test_command_delete_on_a_choice_changes_no_text", assertCommandDeleteOnAChoiceChangesNoText);
    test("test_command_delete_on_a_block_and_a_choice_changes_no_text", assertCommandDeleteOnABlockAndAChoiceChangesNoText);
}

if (import.meta.main) {
    main();
}
