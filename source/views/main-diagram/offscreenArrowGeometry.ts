import { outputBox } from '../../app/dom.ts';

export interface ScreenArea {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export function getVisibleArea(insetPx: number): ScreenArea {
    const outputRect = outputBox.getBoundingClientRect();
    const left = outputRect.left + outputBox.clientLeft + insetPx;
    const top = outputRect.top + outputBox.clientTop + insetPx;
    return { left, top, right: left + outputBox.clientWidth - 2 * insetPx, bottom: top + outputBox.clientHeight - 2 * insetPx };
}

export function isPointInArea(point: DOMPoint, area: ScreenArea) {
    if (point.x < area.left)
        return false;
    if (point.x > area.right)
        return false;
    if (point.y < area.top)
        return false;
    if (point.y > area.bottom)
        return false;
    return true;
}

export function isRectOverlappingArea(rect: DOMRect, area: ScreenArea) {
    if (rect.right < area.left)
        return false;
    if (rect.left > area.right)
        return false;
    if (rect.bottom < area.top)
        return false;
    if (rect.top > area.bottom)
        return false;
    return true;
}

export function getScreenPointAtLength(path: SVGPathElement, length: number, matrix: DOMMatrix) {
    return path.getPointAtLength(length).matrixTransform(matrix);
}

function findLastInsideSampleLength(path: SVGPathElement, totalLength: number, matrix: DOMMatrix, area: ScreenArea, sampleCount: number) {
    let lastInsideLength = -1;
    for (let step = 0; step <= sampleCount; step++) {
        const length = totalLength * step / sampleCount;
        const isInside = isPointInArea(getScreenPointAtLength(path, length, matrix), area);
        if (isInside)
            lastInsideLength = length;
    }
    return lastInsideLength;
}

// Walks the line from its source; returns the last inside length, or null when no point is inside.
// ponytail: fixed sampling along the line, then a bisection; a line that leaves and re-enters the view between two samples can be missed.
export function findLastVisibleLength(path: SVGPathElement, totalLength: number, matrix: DOMMatrix, area: ScreenArea) {
    const sampleCount = 100;
    const lastInsideLength = findLastInsideSampleLength(path, totalLength, matrix, area, sampleCount);
    if (lastInsideLength < 0)
        return null;
    const outsideLength = Math.min(totalLength, lastInsideLength + totalLength / sampleCount);
    return findBisectedLastInsideLength(path, matrix, area, lastInsideLength, outsideLength);
}

function findBisectedLastInsideLength(path: SVGPathElement, matrix: DOMMatrix, area: ScreenArea, lastInsideLength: number, firstOutsideLength: number) {
    const refineSteps = 20;
    let insideLength = lastInsideLength;
    let outsideLength = firstOutsideLength;
    for (let step = 0; step < refineSteps; step++) {
        const middleLength = (insideLength + outsideLength) / 2;
        const isInside = isPointInArea(getScreenPointAtLength(path, middleLength, matrix), area);
        if (isInside)
            insideLength = middleLength;
        else
            outsideLength = middleLength;
    }
    return insideLength;
}
