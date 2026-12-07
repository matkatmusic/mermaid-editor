import { test } from "node:test";
import assert from "node:assert/strict";
import { getHexagonLabelMargin, getHexagonPaddingHeight, getHexagonPointsWidthRatio, getLabelMarginX, getNodePaddingHeight, getNodePaddingWidth, getRectLabelMargin } from "./nodeSizePaddings.ts";

function assertLabelMarginXIsSidePaddingMinusTextPadding() {
    // Scenario: Mermaid draws 16 px per side, the text keeps 4 px, so the side margin is 12 px.
    assert.equal(getLabelMarginX(), 12);
}

function assertRectLabelMarginTakesBackRectanglePadding() {
    // Scenario: a rectangle margin is 8 px up and down, 12 px left and right, all negative.
    assert.equal(getRectLabelMargin(), "-8px -12px");
}

function assertHexagonLabelMarginUsesHexagonMarginUpAndDown() {
    // Scenario: a hexagon margin is 11 px up and down, 12 px left and right, all negative.
    assert.equal(getHexagonLabelMargin(), "-11px -12px");
}

function assertNodePaddingWidthIsTwoTextPaddings() {
    // Scenario: the outer box is the text box plus the padding on both sides. Width padding is 8 px.
    assert.equal(getNodePaddingWidth(), 8);
}

function assertNodePaddingHeightIsTwoTextPaddings() {
    // Scenario: the outer box is the text box plus the padding on both sides. Height padding is 8 px.
    assert.equal(getNodePaddingHeight(), 8);
}

function assertHexagonPaddingHeightIsDrawnPaddingMinusLabelMargins() {
    // Scenario: a hexagon is drawn 35 px higher per side; the label margin takes back 11 px. Padding is 48 px.
    assert.equal(getHexagonPaddingHeight(), 48);
}

function assertHexagonPointsWidthRatioIsFourSevenths() {
    // Scenario: the points of a hexagon add a fraction of its outer height to its width: 4 / 7.
    assert.equal(getHexagonPointsWidthRatio(), 4 / 7);
}

test("test_getLabelMarginX_is_the_mermaid_side_padding_minus_the_text_padding", assertLabelMarginXIsSidePaddingMinusTextPadding);
test("test_getRectLabelMargin_takes_back_the_mermaid_rectangle_padding", assertRectLabelMarginTakesBackRectanglePadding);
test("test_getHexagonLabelMargin_uses_the_hexagon_label_margin_up_and_down", assertHexagonLabelMarginUsesHexagonMarginUpAndDown);
test("test_getNodePaddingWidth_is_two_text_paddings", assertNodePaddingWidthIsTwoTextPaddings);
test("test_getNodePaddingHeight_is_two_text_paddings", assertNodePaddingHeightIsTwoTextPaddings);
test("test_getHexagonPaddingHeight_is_the_drawn_padding_minus_the_label_margin_on_both_sides", assertHexagonPaddingHeightIsDrawnPaddingMinusLabelMargins);
test("test_getHexagonPointsWidthRatio_is_four_sevenths", assertHexagonPointsWidthRatioIsFourSevenths);
