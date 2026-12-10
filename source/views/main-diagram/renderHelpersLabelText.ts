interface TextBounds { left: number; right: number; top: number; bottom: number }

function updateBoundsWithTextNode(bounds: TextBounds, textNode: Node) {
    const range = document.createRange();
    range.selectNodeContents(textNode);
    for (const rect of range.getClientRects()) {
        if (rect.width === 0)
            continue;
        bounds.left = Math.min(bounds.left, rect.left);
        bounds.right = Math.max(bounds.right, rect.right);
        bounds.top = Math.min(bounds.top, rect.top);
        bounds.bottom = Math.max(bounds.bottom, rect.bottom);
    }
}

function computeLabelTextBounds(nodeEl: Element) {
    const bounds: TextBounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    const walker = document.createTreeWalker(nodeEl.querySelector('.nodeLabel')!, NodeFilter.SHOW_TEXT);
    for (let current = walker.nextNode(); current; current = walker.nextNode())
        updateBoundsWithTextNode(bounds, current);
    return bounds;
}

// The size wrapper that fills a sized block is not text, so only text lines count.
export function isPointInsideLabelText(nodeEl: Element, x: number, y: number) {
    const bounds = computeLabelTextBounds(nodeEl);
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}
