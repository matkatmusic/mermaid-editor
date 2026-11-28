// import { diagramBox, outputBox } from '../../app/dom.ts';
import { outputBox } from '../../app/dom.ts';
// import { getNodeId } from '../../views/main-diagram/render-helpers.ts';
import { findGrabAt, getResizeCursor, measureMinimumTextArea, type Grab } from '../../views/main-diagram/node-resize-grab.ts';
import { HEXAGON_PADDING_HEIGHT, HEXAGON_POINTS_WIDTH_RATIO, NODE_PADDING_HEIGHT, NODE_PADDING_WIDTH } from '../../model/node-size.ts';
import { setNodeSize } from './editor-node-size.ts';

let isResizing = false;
let shouldSkipNextClick = false;

// Rule: a drag of the grabbed side by d px (at 100% zoom) adds d to that dimension. The opposite side stays fixed in the outline;
// after the release the layout centres the node again, so the node may shift.
function followResizeDrag(startEvent: MouseEvent, grab: Grab) {
    const startBox = grab.shape.getBoundingClientRect();
    const startSize = grab.shape.getBBox();
    const pixelsPerUnit = startBox.width / startSize.width;
    const minimumText = measureMinimumTextArea(grab.nodeEl, pixelsPerUnit);
    const minimumHeight = minimumText.height + (grab.isHexagon ? HEXAGON_PADDING_HEIGHT : NODE_PADDING_HEIGHT);
    // The two points of a hexagon add width in proportion to its height, so its smallest width depends on its height.
    function getMinimumWidth(height: number) {
        if (grab.isHexagon)
            return minimumText.width + NODE_PADDING_WIDTH + HEXAGON_POINTS_WIDTH_RATIO * height;
        return minimumText.width + NODE_PADDING_WIDTH;
    }
    // A shape drawn smaller than the minimum snaps to the minimum in both dimensions, as the render does for any size line.
    let newHeight = Math.max(minimumHeight, startSize.height);
    let newWidth = Math.max(getMinimumWidth(newHeight), startSize.width);
    let hasMoved = false;
    const outline = document.createElement('div');
    outline.id = 'nodeResizeOutline';
    outline.style.cssText = 'position:fixed;box-sizing:border-box;border:2px dashed #1a73e8;pointer-events:none;z-index:1000';
    document.body.appendChild(outline);
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';
    isResizing = true;

    function drawOutline() {
        const widthPx = newWidth * pixelsPerUnit;
        const heightPx = newHeight * pixelsPerUnit;
        outline.style.width = widthPx + 'px';
        outline.style.height = heightPx + 'px';
        outline.style.left = (grab.left ? startBox.right - widthPx : startBox.left) + 'px';
        outline.style.top = (grab.top ? startBox.bottom - heightPx : startBox.top) + 'px';
    }
    function moveResize(event: MouseEvent) {
        const movedX = (event.clientX - startEvent.clientX) / pixelsPerUnit;
        const movedY = (event.clientY - startEvent.clientY) / pixelsPerUnit;
        hasMoved = true;
        if (grab.bottom)
            newHeight = Math.max(minimumHeight, startSize.height + movedY);
        if (grab.top)
            newHeight = Math.max(minimumHeight, startSize.height - movedY);
        if (grab.right)
            newWidth = Math.max(getMinimumWidth(newHeight), startSize.width + movedX);
        if (grab.left)
            newWidth = Math.max(getMinimumWidth(newHeight), startSize.width - movedX);
        drawOutline();
    }
    function endResize() {
        document.removeEventListener('mousemove', moveResize);
        outline.remove();
        document.body.style.userSelect = previousUserSelect;
        isResizing = false;
        if (!hasMoved)
            return;
        shouldSkipNextClick = true;
        setNodeSize(grab.id, Math.round(newWidth), Math.round(newHeight));
    }
    drawOutline();
    document.addEventListener('mousemove', moveResize);
    document.addEventListener('mouseup', endResize, { once: true });
}

function showResizeCursor(event: MouseEvent) {
    if (isResizing)
        return;
    const grab = findGrabAt(event.clientX, event.clientY);
    outputBox.style.cursor = grab ? getResizeCursor(grab) : '';
}

function startResizeOnMouseDown(event: MouseEvent) {
    shouldSkipNextClick = false;
    if (event.button !== 0)
        return;
    if (event.shiftKey)
        return;
    if (event.metaKey)
        return;
    if (event.ctrlKey)
        return;
    const grab = findGrabAt(event.clientX, event.clientY);
    if (!grab)
        return;
    followResizeDrag(event, grab);
}

// The click after a resize must not select the node and re-render over the new size.
function skipClickAfterResize(event: MouseEvent) {
    if (!shouldSkipNextClick)
        return;
    shouldSkipNextClick = false;
    event.stopPropagation();
}

outputBox.addEventListener('mousemove', showResizeCursor);
outputBox.addEventListener('mousedown', startResizeOnMouseDown);
outputBox.addEventListener('click', skipClickAfterResize, true);
