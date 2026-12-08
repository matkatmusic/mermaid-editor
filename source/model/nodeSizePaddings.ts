// Neo look pads per side: rectangle 16 px wide, 12 px high; hexagon 16 wide, 35 high.
// Label margins take it back, not text padding. Hexagon height: only 11 px, one line keeps 2 px+.
function getBlockPaddings() {
    return { textPadding: 4, mermaidPaddingX: 16, mermaidRectPaddingY: 12, mermaidHexagonPaddingY: 35, hexagonLabelMarginY: 11 };
}
export function getLabelMarginX() {
    return getBlockPaddings().mermaidPaddingX - getBlockPaddings().textPadding;
}
export function getRectLabelMargin() {
    return `-${getBlockPaddings().mermaidRectPaddingY - getBlockPaddings().textPadding}px -${getLabelMarginX()}px`;
}
export function getHexagonLabelMargin() {
    return `-${getBlockPaddings().hexagonLabelMarginY}px -${getLabelMarginX()}px`;
}
// The outer box of a block is its text box plus this much; both test files pin both numbers.
export function getNodePaddingWidth() {
    return 2 * getBlockPaddings().textPadding;
}
export function getNodePaddingHeight() {
    return 2 * getBlockPaddings().textPadding;
}
// A hexagon is drawn this much higher than its text box.
// Its points add 4/7 of the outer height to the width.
export function getHexagonPaddingHeight() {
    return 2 * (getBlockPaddings().mermaidHexagonPaddingY - getBlockPaddings().hexagonLabelMarginY);
}
export function getHexagonPointsWidthRatio() {
    return 4 / 7;
}
