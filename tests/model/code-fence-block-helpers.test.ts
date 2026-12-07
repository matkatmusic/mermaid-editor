import { test } from "node:test";
import assert from "node:assert/strict";
import { getCodeLabel, getFence, assertTextInsideBox, buildHexagonSource, buildRectSource } from "./code-fence-block-helpers.ts";
import type { MainMeasure } from "./code-fence-block-helpers.ts";

function buildMeasureWithTextRects(textRects: MainMeasure["textRects"]): MainMeasure {
    return { codeCount: 0, code: null, nodeText: "", labelLeft: 0, lineLefts: [], box: { left: 0, right: 100, top: 0, bottom: 50 }, textRects };
}

function test_buildRectSource_puts_label_in_first_rectangle_node_and_appends_extra_lines() {
    // Step: build a source with a label and one extra line.
    const source = buildRectSource("Hello", ["  B_TWO --> B_ONE"]);
    // Step: the label is inside the first rectangle node.
    assert.ok(source.includes('  B_ONE["Hello"]'));
    // Step: the extra line is the last line.
    assert.equal(source.split("\n").at(-1), "  B_TWO --> B_ONE");
}
test("buildRectSource puts label in first rectangle node and appends extra lines", test_buildRectSource_puts_label_in_first_rectangle_node_and_appends_extra_lines);

function test_buildHexagonSource_puts_label_in_first_hexagon_node() {
    // Step: build a hexagon source with a label.
    const source = buildHexagonSource("Hello");
    // Step: the label is inside the hexagon node.
    assert.ok(source.includes('  Q_ONE{{"Hello"}}'));
}
test("buildHexagonSource puts label in first hexagon node", test_buildHexagonSource_puts_label_in_first_hexagon_node);

function test_validateCodeLabelHasOneCodeFencePairBetweenIntroAndOutro() {
    // Step: split the label on line breaks and count the fence lines.
    const lines = getCodeLabel().split("<br/>");
    const fence = getFence();
    let fenceCount = 0;
    for (const line of lines) {
        const lineIsFence = line === fence;
        if (lineIsFence)
            fenceCount += 1;
    }
    // Step: two lines are fences.
    assert.equal(fenceCount, 2);
}
test("CODE_LABEL has one code fence pair between intro and outro", test_validateCodeLabelHasOneCodeFencePairBetweenIntroAndOutro);

function test_assertTextInsideBox_accepts_text_inside_box() {
    // Step: one text rectangle is inside the box. No error is thrown.
    assertTextInsideBox(buildMeasureWithTextRects([{ left: 10, right: 90, top: 10, bottom: 40 }]));
}
test("assertTextInsideBox accepts text inside box", test_assertTextInsideBox_accepts_text_inside_box);

function assertTextPastRightEdgeThrows() {
    assertTextInsideBox(buildMeasureWithTextRects([{ left: 10, right: 110, top: 10, bottom: 40 }]));
}
function test_assertTextInsideBox_rejects_text_past_right_edge() {
    // Step: one text rectangle is 10 pixels past the right edge. An error is thrown.
    assert.throws(assertTextPastRightEdgeThrows);
}
test("assertTextInsideBox rejects text past right edge", test_assertTextInsideBox_rejects_text_past_right_edge);

function assertEmptyTextRectsThrows() {
    assertTextInsideBox(buildMeasureWithTextRects([]));
}
function test_assertTextInsideBox_rejects_empty_text_rectangles() {
    // Step: no text rectangles. An error is thrown.
    assert.throws(assertEmptyTextRectsThrows);
}
test("assertTextInsideBox rejects empty text rectangles", test_assertTextInsideBox_rejects_empty_text_rectangles);
