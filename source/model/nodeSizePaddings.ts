// Mermaid (neo look) draws a rectangle 16 px wider and 12 px higher per side.  It draws a hexagon 16 px wider and 35 px higher per side.  Each label gets a negative margin that takes it all back except the text padding.  Hexagon label margin: 11 px per side keeps a one-line label at 2 px or more.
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
// A hexagon is drawn this much higher than its text box.  Its points add this fraction of the outer height to the width.
export function getHexagonPaddingHeight() {
    return 2 * (getBlockPaddings().mermaidHexagonPaddingY - getBlockPaddings().hexagonLabelMarginY);
}
export function getHexagonPointsWidthRatio() {
    return 4 / 7;
}
