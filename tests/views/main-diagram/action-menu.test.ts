import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";
// import { clickActionMenuItem, readActionMenuTexts, rightClickEmptySpaceWithMouse, rightClickNodeWithMouse } from "../../action-menu-helpers.ts";
import { clickActionMenuItem, readActionMenuItemState, readActionMenuTexts, rightClickEmptySpaceWithMouse, rightClickNodeWithMouse } from "../../action-menu-helpers.ts";
import { FILTERED_ROUTE_VIEW_SOURCE, FilteredRouteViewChoice, chooseFilteredRouteView, loadFilteredRouteViewSource } from "../../filtered-route-view-helpers.ts";

registerBrowserHooks(import.meta.url);

const SOURCE = [
    "flowchart TD",
    '  B_ONE["One"]',
    '  B_TWO["Two"]',
    '  B_THREE["Three"]',
    '  B_LONE["Lone"]',
    '  Q_ASK{"Ask?"}',
    '  Q_CHOICE_ASK_YES["Yes"]',
    '  Q_CHOICE_ASK_NO["No"]',
    "  B_ONE --> B_TWO",
    "  B_TWO --> B_THREE",
    "  B_THREE --> Q_ASK",
    "  Q_ASK --> Q_CHOICE_ASK_YES",
    "  Q_ASK --> Q_CHOICE_ASK_NO",
].join("\n");

const ADD_BLOCKS = ["Add Decision Block", "Add Static Block"];

async function startWithSource(source: string) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: source });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    // The page keeps the selection and the open menu of the test before.
    await executeExpression("selectEditorNode(null); document.getElementById('viewportMenu').hidden = true");
}

function readSelectedIds() {
    return executeExpression<string[]>("(state.multiSelectedNodeIds.length ? state.multiSelectedNodeIds : [state.selectedEditorNodeId]).filter(Boolean)");
}

test("test_the_menu_of_a_static_block_lists_the_insert_and_remove_items", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("B_TWO");
    assert.deepEqual(await readActionMenuTexts(), [
        // "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Decision After", "Insert Block Before", "Insert Block After",
        "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Decision After", "Insert Block Before", "Add Leading Block", "Insert Block After",
        "Remove and disconnect", "Remove & delink", ...ADD_BLOCKS,
    ]);
});

test("test_the_menu_of_a_decision_lists_the_choice_items_and_has_no_insert_after", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("Q_ASK");
    assert.deepEqual(await readActionMenuTexts(), [
        // "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Block Before", "Add Choice", "Remove Choices",
        "Insert Decision Before", "Insert Decision & Leading Choice Before", "Insert Block Before", "Add Leading Block", "Add Choice", "Remove Choices",
        "Remove and disconnect", "Remove & delink", ...ADD_BLOCKS,
    ]);
});

test("test_the_menu_of_a_choice_has_add_block_after_and_no_remove_block_item", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("Q_CHOICE_ASK_YES");
    assert.deepEqual(await readActionMenuTexts(), ["Insert Decision After", "Insert Block After", "Remove Choice", "Add Block After", ...ADD_BLOCKS]);
});

test("test_the_menu_of_empty_space_with_no_selection_lists_only_the_two_add_items", async () => {
    await startWithSource(SOURCE);
    await rightClickEmptySpaceWithMouse();
    assert.deepEqual(await readActionMenuTexts(), ADD_BLOCKS);
});

test("test_the_menu_of_two_linked_blocks_lists_remove_and_swap_and_has_no_link", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await clickNodeWithMouse("B_TWO", Modifier.Meta);
    await rightClickNodeWithMouse("B_TWO");
    assert.deepEqual(await readActionMenuTexts(), ["Remove and disconnect", "Remove & delink", "Swap", ...ADD_BLOCKS]);
});

test("test_the_menu_of_two_blocks_with_no_arrow_between_them_lists_link", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await clickNodeWithMouse("B_THREE", Modifier.Meta);
    await rightClickNodeWithMouse("B_THREE");
    assert.ok((await readActionMenuTexts()).includes("Link"));
});

test("test_the_menu_of_three_blocks_in_a_chain_lists_split_off_and_splice_between", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await clickNodeWithMouse("B_TWO", Modifier.Meta);
    await clickNodeWithMouse("B_THREE", Modifier.Meta);
    await rightClickNodeWithMouse("B_TWO");
    const texts = await readActionMenuTexts();
    assert.ok(texts.includes("Split Off"));
    assert.ok(texts.includes("Remove & delink"));
});

test("test_the_menu_hides_remove_items_when_a_choice_is_one_of_the_selected_blocks", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_THREE");
    await clickNodeWithMouse("Q_CHOICE_ASK_YES", Modifier.Meta);
    await rightClickNodeWithMouse("B_THREE");
    const texts = await readActionMenuTexts();
    assert.equal(texts.includes("Remove & delink"), false);
    assert.equal(texts.includes("Remove and disconnect"), false);
});

test("test_a_right_click_on_a_block_that_is_not_selected_selects_that_block", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await rightClickNodeWithMouse("B_THREE");
    assert.deepEqual(await readSelectedIds(), ["B_THREE"]);
});

test("test_a_right_click_on_one_of_several_selected_blocks_keeps_the_selection", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await clickNodeWithMouse("B_THREE", Modifier.Meta);
    await rightClickNodeWithMouse("B_ONE");
    assert.deepEqual((await readSelectedIds()).sort(), ["B_ONE", "B_THREE"]);
});

test("test_a_right_click_on_empty_space_keeps_the_selection", async () => {
    await startWithSource(SOURCE);
    await clickNodeWithMouse("B_ONE");
    await rightClickEmptySpaceWithMouse();
    assert.deepEqual(await readSelectedIds(), ["B_ONE"]);
});

test("test_the_insert_block_after_item_adds_a_block_after_the_selected_block", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("B_TWO");
    await clickActionMenuItem("Insert Block After");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("B_TWO --> B_NEW"), source);
    assert.equal(source.includes("B_TWO --> B_THREE"), false);
});

test("test_the_add_leading_block_item_adds_one_block_with_an_arrow_to_the_selected_block_and_selects_it", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("B_TWO");
    await clickActionMenuItem("Add Leading Block");
    const lines = (await executeExpression<string>("codeBox.value")).split("\n");
    assert.ok(lines.includes('  B_NEW_1["New static block"]'), lines.join("|"));
    assert.deepEqual(lines.filter((line) => line.includes("-->") && line.includes("B_TWO")), ["  B_ONE --> B_TWO", "  B_TWO --> B_THREE", "  B_NEW_1 --> B_TWO"]);
    assert.deepEqual(await readSelectedIds(), ["B_NEW_1"]);
});

test("test_the_add_leading_block_item_is_grey_with_a_reason_in_the_one_path_view", async () => {
    await startWithSource(FILTERED_ROUTE_VIEW_SOURCE);
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await rightClickNodeWithMouse("B_END");
    assert.deepEqual(await readActionMenuItemState("add-leading-static"), { isDisabled: true, title: "Show the full diagram to make this change." });
});

test("test_the_insert_decision_before_item_adds_a_decision_with_two_choices_before_the_selected_block", async () => {
    await startWithSource(SOURCE);
    await rightClickNodeWithMouse("B_TWO");
    await clickActionMenuItem("Insert Decision Before");
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_Y"), source);
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_N"), source);
    assert.ok(source.includes("--> B_TWO"), source);
});

test("test_a_right_click_on_a_block_in_the_downstream_view_selects_it_and_does_not_filter", async () => {
    await loadFilteredRouteViewSource(FILTERED_ROUTE_VIEW_SOURCE);
    await chooseFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await rightClickNodeWithMouse("B_YES");
    assert.deepEqual(await readSelectedIds(), ["B_YES"]);
    assert.deepEqual(await executeExpression("state.filteredRouteView.clickedIds"), []);
});

test("test_the_menu_opens_in_a_filtered_route_view_and_lists_the_block_items", async () => {
    await loadFilteredRouteViewSource(FILTERED_ROUTE_VIEW_SOURCE);
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await rightClickNodeWithMouse("B_START");
    const texts = await readActionMenuTexts();
    assert.ok(texts.includes("Add Static Block"));
    assert.ok(texts.includes("Insert Block After"));
});
