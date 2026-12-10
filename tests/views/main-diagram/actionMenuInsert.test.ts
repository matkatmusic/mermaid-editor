import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchClickOnActionMenuItemByText, readActionMenuItemState, readActionMenuTexts, triggerRightClickOnNodeWithMouse } from "../../actionMenuHelpers.ts";
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, loadFilteredRouteViewSource } from "../../filteredRouteViewHelpers.ts";
import { getActionMenuSource, readSelectedIds, loadSourceIntoEditor } from "./actionMenuSourceHelpers.ts";

async function assertInsertBlockAfterItemAddsBlockAfterSelectedBlock() {
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Insert Block After");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("B_TWO --> B_NEW"), source);
    assert.equal(source.includes("B_TWO --> B_THREE"), false);
}

function getArrowLinesMentioning(lines: string[], blockName: string): string[] {
    const arrowLines: string[] = [];
    for (const line of lines) {
        const isArrowLine = line.includes("-->");
        const mentionsBlock = line.includes(blockName);
        const isArrowLineOfBlock = isArrowLine && mentionsBlock;
        if (isArrowLineOfBlock) {
            arrowLines.push(line);
        }
    }
    return arrowLines;
}

async function assertAddLeadingBlockItemAddsOneBlockWithArrowAndSelectsIt() {
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Add Leading Block");
    const lines = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes('  B_NEW_1["New static block"]'), lines.join("|"));
    assert.deepEqual(getArrowLinesMentioning(lines, "B_TWO"), ["  B_ONE --> B_TWO", "  B_TWO --> B_THREE", "  B_NEW_1 --> B_TWO"]);
    assert.deepEqual(await readSelectedIds(), ["B_NEW_1"]);
}

async function assertAddLeadingBlockItemIsGreyWithReasonInOnePathView() {
    await loadSourceIntoEditor(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await triggerRightClickOnNodeWithMouse("B_END");
    assert.deepEqual(await readActionMenuItemState("add-leading-static"), { isDisabled: true, title: "Show the full diagram to make this change." });
}

async function assertInsertDecisionBeforeItemAddsDecisionWithTwoChoicesBeforeSelectedBlock() {
    await loadSourceIntoEditor(getActionMenuSource());
    await triggerRightClickOnNodeWithMouse("B_TWO");
    await dispatchClickOnActionMenuItemByText("Insert Decision Before");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_Y"), source);
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_N"), source);
    assert.ok(source.includes("--> B_TWO"), source);
}

async function assertRightClickOnBlockInDownstreamViewSelectsItAndDoesNotFilter() {
    await loadFilteredRouteViewSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await triggerRightClickOnNodeWithMouse("B_YES");
    assert.deepEqual(await readSelectedIds(), ["B_YES"]);
    assert.deepEqual(await executeExpression("state.filteredRouteView.clickedIds"), []);
}

async function assertMenuOpensInFilteredRouteViewAndListsBlockItems() {
    await loadFilteredRouteViewSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await triggerRightClickOnNodeWithMouse("B_START");
    const texts = await readActionMenuTexts();
    assert.ok(texts.includes("Add Static Block"));
    assert.ok(texts.includes("Insert Block After"));
}

function registerActionMenuInsertTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_insert_block_after_item_adds_a_block_after_the_selected_block", assertInsertBlockAfterItemAddsBlockAfterSelectedBlock);
    test("test_the_add_leading_block_item_adds_one_block_with_an_arrow_to_the_selected_block_and_selects_it", assertAddLeadingBlockItemAddsOneBlockWithArrowAndSelectsIt);
    test("test_the_add_leading_block_item_is_grey_with_a_reason_in_the_one_path_view", assertAddLeadingBlockItemIsGreyWithReasonInOnePathView);
    test("test_the_insert_decision_before_item_adds_a_decision_with_two_choices_before_the_selected_block", assertInsertDecisionBeforeItemAddsDecisionWithTwoChoicesBeforeSelectedBlock);
    test("test_a_right_click_on_a_block_in_the_downstream_view_selects_it_and_does_not_filter", assertRightClickOnBlockInDownstreamViewSelectsItAndDoesNotFilter);
    test("test_the_menu_opens_in_a_filtered_route_view_and_lists_the_block_items", assertMenuOpensInFilteredRouteViewAndListsBlockItems);
}

describe("action menu insert", registerActionMenuInsertTests);
