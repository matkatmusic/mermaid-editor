import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickAndWaitForRender } from "../../../tests/filtered-route-view-helpers.ts";
import { dispatchMouseClickOnFilterNode, readJson, loadFullDiagramAndSelectDownstreamView } from "../../../tests/actions/navigation/filtered-route-view-downstream-helpers.ts";

async function assertFilterDownstreamViewAddsTheClickedBlockToTheClickList() {
    // Scenario: one click on a drawn block puts that block in the click list.
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode("Q_ASK");
    assert.deepEqual(await readJson("filteredRouteView.clickedIds"), ["Q_ASK"]);
}

async function assertUndoFilterClickRemovesTheLastClickFromTheClickList() {
    // Scenario: the Back button returns the click list to its state before the last click.
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode("Q_ASK");
    await dispatchMouseClickOnFilterNode("B_NO");
    await dispatchMouseClickAndWaitForRender("#backDownstreamViewBtn");
    assert.deepEqual(await readJson("filteredRouteView.clickedIds"), ["Q_ASK"]);
}

async function assertResetDownstreamFilterEmptiesTheClickList() {
    // Scenario: the Reset button clears every click.
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode("Q_ASK");
    await dispatchMouseClickAndWaitForRender("#resetDownstreamViewBtn");
    assert.deepEqual(await readJson("filteredRouteView.clickedIds"), []);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_filterDownstreamView_adds_the_clicked_block_to_the_click_list", assertFilterDownstreamViewAddsTheClickedBlockToTheClickList);
    test("test_undoFilterClick_removes_the_last_click_from_the_click_list", assertUndoFilterClickRemovesTheLastClickFromTheClickList);
    test("test_resetDownstreamFilter_empties_the_click_list", assertResetDownstreamFilterEmptiesTheClickList);
}

if (import.meta.main) {
    main();
}
