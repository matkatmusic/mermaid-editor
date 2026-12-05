import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { readLineNumberLookAfterHover, loadChainScrolledToTop } from "./source-click-scroll-helpers.ts";

async function assertBlockLineNumberShowsUnderlineTooltipAndPointer() {
    await loadChainScrolledToTop();
    assert.deepEqual(await readLineNumberLookAfterHover(2), { underline: "underline", cursor: "pointer", tooltip: "center the main view on this node" });
}

async function assertLineNumberWithNoBlockShowsNoUnderlineOrTooltip() {
    // Step: line 1 is "flowchart TD".
    await loadChainScrolledToTop();
    const look = await readLineNumberLookAfterHover(1);
    assert.equal(look.underline, "none");
    assert.equal(look.tooltip, "");
}

async function assertLineNumberWithTwoBlockNamesShowsNoUnderlineOrTooltip() {
    // Step: line 31 is "B_29 --> B_30".
    await loadChainScrolledToTop();
    const look = await readLineNumberLookAfterHover(31);
    assert.equal(look.underline, "none");
    assert.equal(look.tooltip, "");
}

function registerSourceClickScrollHoverTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_mouse_over_a_line_number_of_a_block_line_shows_underline_tooltip_and_pointer", assertBlockLineNumberShowsUnderlineTooltipAndPointer);
    test("test_mouse_over_a_line_number_of_a_line_with_no_block_shows_no_underline_or_tooltip", assertLineNumberWithNoBlockShowsNoUnderlineOrTooltip);
    test("test_mouse_over_a_line_number_with_two_block_names_shows_no_underline_or_tooltip", assertLineNumberWithTwoBlockNamesShowsNoUnderlineOrTooltip);
}

describe("source click scroll hover", registerSourceClickScrollHoverTests);
