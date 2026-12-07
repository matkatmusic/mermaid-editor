import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickAtPoint, findLineNumberPoint, findTextPoint, readLineNumberLookAfterHover, isBlockInDiagramView, loadChainScrolledToTop, loadOnePathView, readShownPopupText } from "../../../tests/views/editor-drawer/source-click-scroll-helpers.ts";

async function assertClickedWordBlockMovesIntoView() {
    // Scenario: a click on a block name in the editor text moves that block into the diagram view.
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    await dispatchMouseClickAtPoint(await findTextPoint(2, "B_30"));
    assert.equal(await isBlockInDiagramView("B_30"), true);
}

async function assertClickedLineBlockMovesIntoView() {
    // Scenario: a click on a line number moves the one block of that line into the diagram view.
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    await dispatchMouseClickAtPoint(await findLineNumberPoint(2));
    assert.equal(await isBlockInDiagramView("B_30"), true);
}

async function assertHiddenBlockShowsPopup() {
    // Scenario: a click on the name of a block that the view hides shows the not-in-diagram popup.
    await loadOnePathView();
    await dispatchMouseClickAtPoint(await findTextPoint(7, "B_NO"));
    assert.equal(await readShownPopupText(), "not in diagram: hidden by view type");
}

async function assertLineWithOneBlockNameSetsTooltip() {
    // Scenario: a hover on the line number of a one-block line sets the tooltip.
    await loadChainScrolledToTop();
    const look = await readLineNumberLookAfterHover(2);
    assert.equal(look.tooltip, "center the main view on this node");
}

async function assertLineWithTwoBlockNamesSetsNoTooltip() {
    // Scenario: a hover on the line number of a two-block line sets no tooltip.
    await loadChainScrolledToTop();
    const look = await readLineNumberLookAfterHover(31);
    assert.equal(look.tooltip, "");
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_moveClickedWordBlockIntoView_moves_the_clicked_block_into_view", assertClickedWordBlockMovesIntoView);
    test("test_moveClickedLineBlockIntoView_moves_the_block_of_the_clicked_line_into_view", assertClickedLineBlockMovesIntoView);
    test("test_moveBlockIntoView_shows_the_popup_for_a_hidden_block", assertHiddenBlockShowsPopup);
    test("test_setHoveredLineNumberTooltip_sets_the_title_on_a_line_with_one_block_name", assertLineWithOneBlockNameSetsTooltip);
    test("test_setHoveredLineNumberTooltip_sets_no_title_on_a_line_with_two_block_names", assertLineWithTwoBlockNamesSetsNoTooltip);
}

if (import.meta.main) {
    main();
}
