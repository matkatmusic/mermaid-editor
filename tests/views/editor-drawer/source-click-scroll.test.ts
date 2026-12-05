import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickAtPoint, findLineNumberPoint, findTextPoint, isBlockInDiagramView, loadChainScrolledToTop } from "./source-click-scroll-helpers.ts";

async function assertClickOnABlockNameScrollsThatBlockIntoView() {
    // Step: the last block starts outside the diagram view.
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    // Step: click its name in the editor text.
    await dispatchMouseClickAtPoint(await findTextPoint(2, "B_30"));
    assert.equal(await isBlockInDiagramView("B_30"), true);
}

async function assertClickOnALineNumberScrollsTheBlockOfThatLineIntoView() {
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    // Step: line 2 names one block.
    await dispatchMouseClickAtPoint(await findLineNumberPoint(2));
    assert.equal(await isBlockInDiagramView("B_30"), true);
}

function registerSourceClickScrollTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_click_on_a_block_name_scrolls_that_block_into_view", assertClickOnABlockNameScrollsThatBlockIntoView);
    test("test_click_on_a_line_number_scrolls_the_block_of_that_line_into_view", assertClickOnALineNumberScrollsTheBlockOfThatLineIntoView);
}

describe("source click scroll", registerSourceClickScrollTests);
