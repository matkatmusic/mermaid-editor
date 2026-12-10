import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchClickOnActionMenuItemByText, readActionMenuItemState, triggerRightClickOnNodeWithMouse } from "../../actionMenuHelpers.ts";
import { getFilteredRouteViewSource, FilteredRouteViewChoice, selectFilteredRouteView, loadFilteredRouteViewSource } from "../../filteredRouteViewHelpers.ts";
import { getActionMenuSource, readSelectedIds, loadSourceIntoEditor } from "./actionMenuSourceHelpers.ts";

// B_END has no child. B_AFTER_ASK has a block parent and a decision parent. B_YES has a choice parent.
function getConvertConditionSource() {
    return [
        "flowchart TD",
        '  B_ROOT["Root"]',
        '  B_END["End"]',
        '  B_START["Start"]',
        '  Q_ASK{"Ask?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  B_AFTER_ASK["After ask"]',
        '  B_YES["Yes block"]',
        '  B_DONE["Done"]',
        "  B_ROOT --> B_END",
        // A block with only a decision parent cannot be selected, so a block leads to it too.
        "  B_START --> B_AFTER_ASK",
        "  Q_ASK --> B_AFTER_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES",
        "  B_AFTER_ASK --> B_DONE",
        "  Q_CHOICE_ASK_YES --> B_YES",
        "  B_YES --> B_DONE",
    ].join("\n");
}

async function readConvertItemState(source: string, nodeId: string) {
    await loadSourceIntoEditor(source);
    await triggerRightClickOnNodeWithMouse(nodeId);
    return readActionMenuItemState("convert-to-leading-static");
}

async function assertItemIsShownForBlockWithBlockParentAndOneChild() {
    assert.notEqual(await readConvertItemState(getActionMenuSource(), "B_TWO"), null);
}

async function assertItemIsShownForBlockWithChoiceParent() {
    assert.notEqual(await readConvertItemState(getConvertConditionSource(), "B_YES"), null);
}

async function assertItemIsHiddenForBlockWithNoParent() {
    assert.equal(await readConvertItemState(getActionMenuSource(), "B_ONE"), null);
}

async function assertItemIsHiddenForBlockWithNoChild() {
    assert.equal(await readConvertItemState(getConvertConditionSource(), "B_END"), null);
}

async function assertItemIsHiddenForBlockWithDecisionParent() {
    assert.equal(await readConvertItemState(getConvertConditionSource(), "B_AFTER_ASK"), null);
}

async function convertSecondBlock() {
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Convert to Leading Block");
}

async function assertClickMovesArrowToChildAndKeepsBlockSelected() {
    await convertSecondBlock();
    const lines = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes("  B_ONE --> B_THREE"), lines.join("|"));
    assert.ok(lines.includes("  B_TWO --> B_THREE"), lines.join("|"));
    assert.equal(lines.includes("  B_ONE --> B_TWO"), false);
    assert.deepEqual(await readSelectedIds(), ["B_TWO"]);
}

// The user's report: Split Off did not work when the first block was a choice.
async function assertClickWithChoiceParentMovesArrowToChild() {
    await loadSourceIntoEditor(getConvertConditionSource());
    await triggerRightClickOnNodeWithMouse("B_YES");
    await dispatchClickOnActionMenuItemByText("Convert to Leading Block");
    const lines = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes("  Q_CHOICE_ASK_YES --> B_DONE"), lines.join("|"));
    assert.ok(lines.includes("  B_YES --> B_DONE"), lines.join("|"));
}

async function assertOneUndoBringsTheOldTextBack() {
    await loadSourceIntoEditor(getActionMenuSource());
    const sourceBefore = await executeExpression<string>("codeBox.value");
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Convert to Leading Block");
    assert.notEqual(await executeExpression<string>("codeBox.value"), sourceBefore);
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // Step: the save adds a settings block after the diagram text.
    const sourceAfterUndo = await executeExpression<string>("codeBox.value");
    assert.equal(sourceAfterUndo.split("\n%%%%====")[0], sourceBefore);
}

async function assertItemIsGreyWithReasonInOnePathView() {
    await loadFilteredRouteViewSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await triggerRightClickOnNodeWithMouse("B_YES");
    assert.deepEqual(await readActionMenuItemState("convert-to-leading-static"), { isDisabled: true, title: "Show the full diagram to make this change." });
}

function registerActionMenuConvertToLeadingTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_convert_item_is_shown_for_a_block_with_a_block_parent_and_one_child", assertItemIsShownForBlockWithBlockParentAndOneChild);
    test("test_the_convert_item_is_shown_for_a_block_with_a_choice_parent", assertItemIsShownForBlockWithChoiceParent);
    test("test_the_convert_item_is_hidden_for_a_block_with_no_parent", assertItemIsHiddenForBlockWithNoParent);
    test("test_the_convert_item_is_hidden_for_a_block_with_no_child", assertItemIsHiddenForBlockWithNoChild);
    test("test_the_convert_item_is_hidden_for_a_block_with_a_decision_parent", assertItemIsHiddenForBlockWithDecisionParent);
    test("test_a_click_on_the_convert_item_moves_the_arrow_to_the_child_and_keeps_the_block_selected", assertClickMovesArrowToChildAndKeepsBlockSelected);
    test("test_a_click_on_the_convert_item_of_a_block_after_a_choice_moves_the_choice_arrow_to_the_child", assertClickWithChoiceParentMovesArrowToChild);
    test("test_one_undo_after_a_convert_brings_the_old_text_back", assertOneUndoBringsTheOldTextBack);
    test("test_the_convert_item_is_grey_with_a_reason_in_the_one_path_view", assertItemIsGreyWithReasonInOnePathView);
}

describe("action menu convert to leading block", registerActionMenuConvertToLeadingTests);
