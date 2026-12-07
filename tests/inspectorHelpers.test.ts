import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "./editor-helpers.ts";
import { selectDestination, triggerInspectorAction, readDestinationRender, readDestinationState, readInspectorActions, readInspectorFocus, getInspectorPlacement, readInspectorState } from "./inspectorHelpers.ts";

async function assertInspectorStateReadsTheSelectedBlockAsVisible() {
    // Select the LetGo block, then read the inspector state.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.equal((await readInspectorState()).hidden, false);
}

async function assertInspectorPlacementReadsACardWidthAboveZero() {
    // Select the LetGo block, then read where the card sits.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.ok((await getInspectorPlacement()).width > 0);
}

async function assertDestinationStateReadsTheTerminalOptionFirst() {
    // Select the LetGo block, then read the destination options.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.deepEqual((await readDestinationState()).options[0], { value: "", text: "Terminal" });
}

async function assertChooseDestinationSetsTheDestinationSelectValue() {
    // Select the LetGo block and choose a new static block as the destination.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    await selectDestination("new-static");
    // The page adds the new block below LetGo at once, then draws the list again.
    assert.match(await executeExpression<string>("codeBox.value"), /B_LetGo --> B_NEW_1/);
}

async function assertInspectorActionsReadsTheButtonsOfTheActionList() {
    // Select the LetGo block, then read the action list as an array.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.ok(Array.isArray(await readInspectorActions()));
}

async function assertInspectorFocusReadsTheSelectedBlockId() {
    // Select the LetGo block, then read the selected block id.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.equal((await readInspectorFocus()).selectedId, "B_LetGo");
}

async function assertDestinationRenderReadsTheDestinationLabel() {
    // Select the LetGo block, then read the destination row label.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    assert.equal((await readDestinationRender()).labelText, "Destination:");
}

async function assertClickInspectorActionRunsTheMenuItemAndKeepsThePageAlive() {
    // Select the LetGo block, click the insert-static-after menu item, then read the inspector state.
    await resetEditorFixture();
    await dispatchNodeClick("B_LetGo");
    await triggerInspectorAction("insert-static-after");
    assert.equal(typeof (await readInspectorState()).title, "string");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_inspector_state_reads_the_selected_block_as_visible", assertInspectorStateReadsTheSelectedBlockAsVisible);
    test("test_inspector_placement_reads_a_card_width_above_zero", assertInspectorPlacementReadsACardWidthAboveZero);
    test("test_destination_state_reads_the_terminal_option_first", assertDestinationStateReadsTheTerminalOptionFirst);
    test("test_choose_destination_sets_the_destination_select_value", assertChooseDestinationSetsTheDestinationSelectValue);
    test("test_inspector_actions_reads_the_buttons_of_the_action_list", assertInspectorActionsReadsTheButtonsOfTheActionList);
    test("test_inspector_focus_reads_the_selected_block_id", assertInspectorFocusReadsTheSelectedBlockId);
    test("test_destination_render_reads_the_destination_label", assertDestinationRenderReadsTheDestinationLabel);
    test("test_click_inspector_action_runs_the_menu_item_and_keeps_the_page_alive", assertClickInspectorActionRunsTheMenuItemAndKeepsThePageAlive);
}

if (import.meta.main) {
    main();
}
