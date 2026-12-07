import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { buildSource, getHundredCharacters, getMaximumPaddingPx, getMinimumPaddingPx, getSixtyCharacters, getTolerancePx, loadSource, measureNode, type Measured } from "./nodeBoxPaddingHelpers.ts";
function computePaddings(measured: Measured) {
    return {
        left: measured.text.left - measured.box.left,
        right: measured.box.right - measured.text.right,
        top: measured.text.top - measured.box.top,
        bottom: measured.box.bottom - measured.text.bottom,
    };
}
function assertPaddingBetweenThreeAndFivePixels(measured: Measured) {
    const paddings = computePaddings(measured);
    const lowestAllowedPadding = getMinimumPaddingPx() - getTolerancePx();
    const highestAllowedPadding = getMaximumPaddingPx() + getTolerancePx();
    for (const [side, padding] of Object.entries(paddings)) {
        const isAtLeastLowestAllowed = padding >= lowestAllowedPadding;
        const isAtMostHighestAllowed = padding <= highestAllowedPadding;
        const message = `${side} padding ${padding}px: ${JSON.stringify(measured)}`;
        assert.ok(isAtLeastLowestAllowed, message);
        assert.ok(isAtMostHighestAllowed, message);
    }
}
async function assertSixtyCharacterLabelIsOneLineWithFourPixelPadding() {
    await loadSource(buildSource(getSixtyCharacters()));
    const measured = await measureNode("B_ONE", "rect");
    console.log(`MEASURED 60 characters: ${JSON.stringify(measured)}`);
    assert.equal(measured.lineCount, 1, JSON.stringify(measured));
    assertPaddingBetweenThreeAndFivePixels(measured);
}
async function assertHundredCharacterLabelWrapsIntoTwoLines() {
    await loadSource(buildSource(getHundredCharacters()));
    const measured = await measureNode("B_ONE", "rect");
    console.log(`MEASURED 100 characters: ${JSON.stringify(measured)}`);
    assert.equal(measured.lineCount, 2, JSON.stringify(measured));
    assert.ok(measured.text.width <= measured.columnWidthPx + getTolerancePx(), JSON.stringify(measured));
    assertPaddingBetweenThreeAndFivePixels(measured);
}
async function assertHexagonKeepsItsTextInsideThePolygon() {
    const sourceLines = ["flowchart TD", `  Q_ONE{{"${getHundredCharacters()}"}}`, '  B_TWO["Two"]', "  Q_ONE --> B_TWO"];
    await loadSource(sourceLines.join("\n"));
    const measured = await measureNode("Q_ONE", "polygon");
    const tolerance = getTolerancePx();
    console.log(`MEASURED hexagon: ${JSON.stringify(measured)}`);
    assert.equal(measured.lineCount, 2, JSON.stringify(measured));
    assert.ok(measured.text.width <= measured.columnWidthPx + tolerance, JSON.stringify(measured));
    assert.ok(measured.text.left >= measured.box.left - tolerance, JSON.stringify(measured));
    assert.ok(measured.text.right <= measured.box.right + tolerance, JSON.stringify(measured));
    // Mermaid draws a hexagon 70 px higher than its label box.
    // So 48 px of vertical padding is the smallest that centres the text.
    const topPadding = measured.text.top - measured.box.top;
    const bottomPadding = measured.box.bottom - measured.text.bottom;
    assert.ok(Math.abs(topPadding - bottomPadding) <= tolerance, `hexagon text is not centred: ${JSON.stringify(measured)}`);
    assert.ok(topPadding + bottomPadding <= 48 + tolerance, `hexagon vertical padding ${topPadding + bottomPadding}px: ${JSON.stringify(measured)}`);
}
async function assertStoredSizeLineStillSetsTheBoxSize() {
    const storedSizeLine = '%% ==props==: {"blockId":"B_ONE","width":500,"height":150}';
    await loadSource(buildSource(getSixtyCharacters(), [storedSizeLine]));
    const measured = await measureNode("B_ONE", "rect");
    console.log(`MEASURED stored size: ${JSON.stringify(measured)}`);
    assert.ok(Math.abs(measured.box.width - 500) < 1.5, JSON.stringify(measured));
    assert.ok(Math.abs(measured.box.height - 150) < 1.5, JSON.stringify(measured));
}
function registerNodeBoxPaddingTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_60_character_label_is_one_line_and_its_box_is_the_text_box_plus_4px_padding", assertSixtyCharacterLabelIsOneLineWithFourPixelPadding);
    test("test_a_100_character_label_wraps_into_two_lines_that_are_at_most_80_characters_wide", assertHundredCharacterLabelWrapsIntoTwoLines);
    test("test_a_hexagon_decision_keeps_its_text_inside_the_polygon_with_the_same_wrap_width", assertHexagonKeepsItsTextInsideThePolygon);
    test("test_a_stored_size_line_still_sets_the_box_size", assertStoredSizeLineStillSetsTheBoxSize);
}
describe("node box padding", registerNodeBoxPaddingTests);
