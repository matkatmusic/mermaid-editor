import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../cdp.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
function getSixtyCharacters(): string {
    const repeatedWords = "abcdefghi ".repeat(6);
    const trimmedWords = repeatedWords.trim();
    return trimmedWords.padEnd(60, "x");
}
function getHundredCharacters(): string {
    const repeatedWords = "abcdefghi ".repeat(10);
    const trimmedWords = repeatedWords.trim();
    return trimmedWords.padEnd(100, "x");
}
function getMinimumPaddingPx(): number {
    return 3;
}
function getMaximumPaddingPx(): number {
    return 5;
}
function getTolerancePx(): number {
    return 1;
}
async function loadSource(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(600);
}
function buildSource(label: string, extraLines: string[] = []) {
    return ["flowchart TD", `  B_ONE["${label}"]`, '  B_TWO["Two"]', "  B_ONE --> B_TWO", ...extraLines].join("\n");
}
interface Measured {
    box: { left: number; right: number; top: number; bottom: number; width: number; height: number };
    text: { left: number; right: number; top: number; bottom: number; width: number; height: number };
    textLines: Measured["box"];
    lineCount: number;
    columnWidthPx: number;
}
function buildFindShapeAndLabelScript(id: string, shapeTag: string): string {
    return `
        const node = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const shapeBox = node.querySelector('${shapeTag}').getBoundingClientRect();
        const label = node.querySelector('.nodeLabel');
    `;
}
function buildStartLineRangesScript(): string {
    return `
        const lineTops = new Set();
        let left = Infinity, right = -Infinity;
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    `;
}
function buildLoopOverLineRangesScript(): string {
    return `
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(current);
            for (const rect of range.getClientRects()) {
                if (rect.width === 0)
                    continue;
                lineTops.add(Math.round(rect.top));
                left = Math.min(left, rect.left);
                right = Math.max(right, rect.right);
            }
        }
    `;
}
function buildMeasureLineRangesScript(): string {
    const startLineRangesScript = buildStartLineRangesScript();
    const loopOverLineRangesScript = buildLoopOverLineRangesScript();
    return startLineRangesScript + loopOverLineRangesScript;
}
function buildMeasureColumnWidthScript(): string {
    return `
        const labelBox = label.querySelector('div').getBoundingClientRect();
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:80ch';
        label.appendChild(probe);
        const columnWidthPx = probe.getBoundingClientRect().width;
        probe.remove();
    `;
}
function buildReturnMeasurementScript(): string {
    return `
        const toBox = (l, r, t, b) => ({ left: l, right: r, top: t, bottom: b, width: r - l, height: b - t });
        return {
            box: toBox(shapeBox.left, shapeBox.right, shapeBox.top, shapeBox.bottom),
            text: toBox(labelBox.left, labelBox.right, labelBox.top, labelBox.bottom),
            textLines: toBox(left, right, labelBox.top, labelBox.bottom),
            lineCount: lineTops.size,
            columnWidthPx,
        };
    `;
}
// The text box is the label box, as wide as its longest line or 80 characters. The box is the node shape.
async function measureNode(id: string, shapeTag: string): Promise<Measured> {
    const findShapeAndLabelScript = buildFindShapeAndLabelScript(id, shapeTag);
    const measureLineRangesScript = buildMeasureLineRangesScript();
    const measureColumnWidthScript = buildMeasureColumnWidthScript();
    const returnMeasurementScript = buildReturnMeasurementScript();
    const expression = `JSON.stringify((() => {${findShapeAndLabelScript}${measureLineRangesScript}${measureColumnWidthScript}${returnMeasurementScript}})())`;
    return JSON.parse(await executeExpression(expression));
}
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
    // Mermaid draws a hexagon 70 px higher than its label box, so 48 px of vertical padding is the smallest that centres the text.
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
