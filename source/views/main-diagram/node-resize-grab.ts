import { diagramBox } from '../../app/dom.ts';
import { getNodeId } from './render-helpers.ts';
import { isBlockOrChoiceId, isDecisionId } from '../../model/editor-parse.ts';

// ponytail: every mouse move tests the shape of every block and decision; a diagram with thousands of nodes needs a spatial index.
function getGrabMarginPx() {
    return 6;
}

export interface Grab {
    nodeEl: Element;
    shape: SVGGraphicsElement;
    id: string;
    isHexagon: boolean;
    left: boolean;
    right: boolean;
    top: boolean;
    bottom: boolean;
}

function isPointInGrabBand(x: number, y: number, box: DOMRect) {
    const margin = getGrabMarginPx();
    const isLeftOfBand = x < box.left - margin;
    const isRightOfBand = x > box.right + margin;
    const isAboveBand = y < box.top - margin;
    const isBelowBand = y > box.bottom + margin;
    const isOutsideBand = isLeftOfBand || isRightOfBand || isAboveBand || isBelowBand;
    return !isOutsideBand;
}

function measureNearSides(x: number, y: number, box: DOMRect) {
    const margin = getGrabMarginPx();
    const left = Math.abs(x - box.left) <= margin;
    const right = Math.abs(x - box.right) <= margin;
    const top = Math.abs(y - box.top) <= margin;
    const bottom = Math.abs(y - box.bottom) <= margin;
    return { left, right, top, bottom };
}

// Block and choice: a band of getGrabMarginPx() on both sides of the box outline.
function findRectangleGrabAt(x: number, y: number, nodeEl: Element, id: string): Grab | null {
    const shape = nodeEl.querySelector('rect');
    if (!shape)
        return null;
    const box = shape.getBoundingClientRect();
    const isInBand = isPointInGrabBand(x, y, box);
    if (!isInBand)
        return null;
    const sides = measureNearSides(x, y, box);
    const isNearOutline = sides.left || sides.right || sides.top || sides.bottom;
    if (!isNearOutline)
        return null;
    return { nodeEl, shape, id, isHexagon: false, ...sides };
}

function findHexagonPolygon(nodeEl: Element) {
    const shape = nodeEl.querySelector('polygon');
    if (!shape)
        return null;
    const hexagonPointCount = 6;
    const hasHexagonShape = shape.points.numberOfItems === hexagonPointCount;
    if (!hasHexagonShape)
        return null;
    return shape;
}

function getScreenPoints(shape: SVGPolygonElement) {
    const matrix = shape.getScreenCTM()!;
    const points: DOMPoint[] = [];
    for (const point of shape.points)
        points.push(new DOMPoint(point.x, point.y).matrixTransform(matrix));
    return points;
}

function collectCoordinates(points: DOMPoint[], axis: 'x' | 'y') {
    const coordinates: number[] = [];
    for (const point of points)
        coordinates.push(point[axis]);
    return coordinates;
}

function measureBounds(points: DOMPoint[]) {
    const xs = collectCoordinates(points, 'x');
    const ys = collectCoordinates(points, 'y');
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

function collectTopEdgeXs(points: DOMPoint[], boxTop: number) {
    const xs: number[] = [];
    for (const point of points) {
        const isOnTopEdge = Math.abs(point.y - boxTop) < 1;
        if (isOnTopEdge)
            xs.push(point.x);
    }
    return xs;
}

function findHexagonFlatEdgeAt(x: number, y: number, bounds: ReturnType<typeof measureBounds>, topEdgeXs: number[]) {
    const margin = getGrabMarginPx();
    const isOverFlatEdge = x >= Math.min(...topEdgeXs) && x <= Math.max(...topEdgeXs);
    if (!isOverFlatEdge)
        return null;
    const isNearTop = Math.abs(y - bounds.top) <= margin;
    if (isNearTop)
        return { top: true };
    const isNearBottom = Math.abs(y - bounds.bottom) <= margin;
    if (isNearBottom)
        return { bottom: true };
    return null;
}

function findHexagonPointAt(x: number, y: number, bounds: ReturnType<typeof measureBounds>) {
    const margin = getGrabMarginPx();
    const middleY = (bounds.top + bounds.bottom) / 2;
    const isNearMiddleHeight = Math.abs(y - middleY) <= 2 * margin;
    if (!isNearMiddleHeight)
        return null;
    const isNearLeft = Math.abs(x - bounds.left) <= margin;
    if (isNearLeft)
        return { left: true };
    const isNearRight = Math.abs(x - bounds.right) <= margin;
    if (isNearRight)
        return { right: true };
    return null;
}

// Hexagon decision: grab only the flat top edge, flat bottom edge, left point and right point.
function findHexagonGrabAt(x: number, y: number, nodeEl: Element, id: string): Grab | null {
    const shape = findHexagonPolygon(nodeEl);
    if (!shape)
        return null;
    const points = getScreenPoints(shape);
    const bounds = measureBounds(points);
    const topEdgeXs = collectTopEdgeXs(points, bounds.top);
    const flatEdge = findHexagonFlatEdgeAt(x, y, bounds, topEdgeXs);
    const sides = flatEdge ?? findHexagonPointAt(x, y, bounds);
    if (!sides)
        return null;
    return { nodeEl, shape, id, isHexagon: true, left: false, right: false, top: false, bottom: false, ...sides };
}

export function findGrabAt(x: number, y: number): Grab | null {
    for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
        const id = getNodeId(nodeEl);
        let grab: Grab | null = null;
        const isRectangle = isBlockOrChoiceId(id);
        if (isRectangle)
            grab = findRectangleGrabAt(x, y, nodeEl, id);
        const isDecision = isDecisionId(id);
        if (isDecision)
            grab = findHexagonGrabAt(x, y, nodeEl, id);
        if (grab)
            return grab;
    }
    return null;
}

export function getResizeCursor(grab: Grab) {
    const isOnVerticalSide = grab.left || grab.right;
    const isOnHorizontalSide = grab.top || grab.bottom;
    if (!isOnHorizontalSide)
        return 'ew-resize';
    if (!isOnVerticalSide)
        return 'ns-resize';
    const isOnFallingDiagonal = (grab.left && grab.top) || (grab.right && grab.bottom);
    return isOnFallingDiagonal ? 'nwse-resize' : 'nesw-resize';
}

// Smallest text area in px at 100% zoom: 25 "0" characters wide, 2 text rows high.
export function measureMinimumTextArea(nodeEl: Element, pixelsPerUnit: number) {
    const label = nodeEl.querySelector('.nodeLabel')!;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:25ch;height:2lh';
    label.appendChild(probe);
    const probeBox = probe.getBoundingClientRect();
    probe.remove();
    return { width: probeBox.width / pixelsPerUnit, height: probeBox.height / pixelsPerUnit };
}
