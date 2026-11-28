import { diagramBox } from '../../app/dom.ts';
import { getNodeId } from './render-helpers.ts';
import { isBlockOrChoiceId, isDecisionId } from '../../model/editor-parse.ts';

// ponytail: every mouse move tests the shape of every block and decision; a diagram with thousands of nodes needs a spatial index.
const GRAB_MARGIN_PX = 6;
const HEXAGON_POINT_COUNT = 6;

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

// Block and choice: a band of GRAB_MARGIN_PX on both sides of the box outline.
function findRectangleGrabAt(x: number, y: number, nodeEl: Element, id: string): Grab | null {
    const shape = nodeEl.querySelector('rect');
    if (!shape)
        return null;
    const box = shape.getBoundingClientRect();
    if (x < box.left - GRAB_MARGIN_PX)
        return null;
    if (x > box.right + GRAB_MARGIN_PX)
        return null;
    if (y < box.top - GRAB_MARGIN_PX)
        return null;
    if (y > box.bottom + GRAB_MARGIN_PX)
        return null;
    const left = Math.abs(x - box.left) <= GRAB_MARGIN_PX;
    const right = Math.abs(x - box.right) <= GRAB_MARGIN_PX;
    const top = Math.abs(y - box.top) <= GRAB_MARGIN_PX;
    const bottom = Math.abs(y - box.bottom) <= GRAB_MARGIN_PX;
    const isNearOutline = left || right || top || bottom;
    if (!isNearOutline)
        return null;
    return { nodeEl, shape, id, isHexagon: false, left, right, top, bottom };
}

// Hexagon decision: only the flat top edge, the flat bottom edge, the left point and the right point. A diamond has no grab place.
function findHexagonGrabAt(x: number, y: number, nodeEl: Element, id: string): Grab | null {
    const shape = nodeEl.querySelector('polygon');
    if (!shape)
        return null;
    if (shape.points.numberOfItems !== HEXAGON_POINT_COUNT)
        return null;
    const matrix = shape.getScreenCTM()!;
    const points = [...shape.points].map((point) => new DOMPoint(point.x, point.y).matrixTransform(matrix));
    const boxLeft = Math.min(...points.map((point) => point.x));
    const boxRight = Math.max(...points.map((point) => point.x));
    const boxTop = Math.min(...points.map((point) => point.y));
    const boxBottom = Math.max(...points.map((point) => point.y));
    const middleY = (boxTop + boxBottom) / 2;
    const topEdgeXs = points.filter((point) => Math.abs(point.y - boxTop) < 1).map((point) => point.x);
    const isOverFlatEdge = x >= Math.min(...topEdgeXs) && x <= Math.max(...topEdgeXs);
    const isNearMiddleHeight = Math.abs(y - middleY) <= 2 * GRAB_MARGIN_PX;
    const grab = { nodeEl, shape, id, isHexagon: true, left: false, right: false, top: false, bottom: false };
    if (isOverFlatEdge) {
        if (Math.abs(y - boxTop) <= GRAB_MARGIN_PX)
            return { ...grab, top: true };
        if (Math.abs(y - boxBottom) <= GRAB_MARGIN_PX)
            return { ...grab, bottom: true };
    }
    if (isNearMiddleHeight) {
        if (Math.abs(x - boxLeft) <= GRAB_MARGIN_PX)
            return { ...grab, left: true };
        if (Math.abs(x - boxRight) <= GRAB_MARGIN_PX)
            return { ...grab, right: true };
    }
    return null;
}

export function findGrabAt(x: number, y: number): Grab | null {
    for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
        const id = getNodeId(nodeEl);
        let grab: Grab | null = null;
        if (isBlockOrChoiceId(id))
            grab = findRectangleGrabAt(x, y, nodeEl, id);
        if (isDecisionId(id))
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

// The text area of the render wrapper at its smallest, in px at 100% zoom: 25 "0" characters wide and 2 text rows high.
export function measureMinimumTextArea(nodeEl: Element, pixelsPerUnit: number) {
    const label = nodeEl.querySelector('.nodeLabel')!;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:25ch;height:2lh';
    label.appendChild(probe);
    const probeBox = probe.getBoundingClientRect();
    probe.remove();
    return { width: probeBox.width / pixelsPerUnit, height: probeBox.height / pixelsPerUnit };
}
