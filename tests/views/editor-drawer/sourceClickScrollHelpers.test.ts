import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { findLineNumberPoint, findTextPoint, isBlockInDiagramView, loadChainScrolledToTop, readShownPopupText } from "./sourceClickScrollHelpers.ts";

async function assertLoadChainScrolledToTopShowsFirstBlockAndHidesLastBlock() {
    // Step: load the 30 block chain, scrolled to the top.
    await loadChainScrolledToTop();
    // Step: the first block is inside the diagram view, and the last block is below it.
    assert.equal(await isBlockInDiagramView("B_1"), true);
    assert.equal(await isBlockInDiagramView("B_30"), false);
}

async function assertFindTextPointReturnsAPointInsideTheEditorLine() {
    await loadChainScrolledToTop();
    // Step: line 2 is `  B_30["Last"]`.
    const point = await findTextPoint(2, "B_30");
    assert.ok(point.x > 0);
    assert.ok(point.y > 0);
}

async function assertFindLineNumberPointReturnsAPointLeftOfTheLineText() {
    await loadChainScrolledToTop();
    const numberPoint = await findLineNumberPoint(2);
    const textPoint = await findTextPoint(2, "B_30");
    assert.ok(numberPoint.x < textPoint.x);
}

async function assertReadShownPopupTextReturnsEmptyTextWhenNoPopupShows() {
    await loadChainScrolledToTop();
    assert.equal(await readShownPopupText(), "");
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_loadChainScrolledToTop_shows_first_block_and_hides_last_block", assertLoadChainScrolledToTopShowsFirstBlockAndHidesLastBlock);
    test("test_findTextPoint_returns_a_point_inside_the_editor_line", assertFindTextPointReturnsAPointInsideTheEditorLine);
    test("test_findLineNumberPoint_returns_a_point_left_of_the_line_text", assertFindLineNumberPointReturnsAPointLeftOfTheLineText);
    test("test_readShownPopupText_returns_empty_text_when_no_popup_shows", assertReadShownPopupTextReturnsEmptyTextWhenNoPopupShows);
}

if (import.meta.main) {
    main();
}
