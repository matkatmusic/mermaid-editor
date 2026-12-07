// import { diagramBox, outputBox } from '../../app/dom.ts';
import { outputBox } from '../../app/dom.ts';
// import { getNodeId } from '../../views/main-diagram/renderHelpers.ts';
import { findGrabAt, getResizeCursor, measureMinimumTextArea, type Grab } from '../../views/main-diagram/nodeResizeGrab.ts';
import { getHexagonPaddingHeight, getHexagonPointsWidthRatio, getNodePaddingHeight, getNodePaddingWidth } from '../../model/nodeSizePaddings.ts';
import { setNodeSize } from './editorNodeSize.ts';

class NodeResizeState {
    private static instance = new NodeResizeState();
    public isResizing = false;
    public shouldSkipNextClick = false;
    private constructor() {}
    public static getInstance(): NodeResizeState {
        return NodeResizeState.instance;
    }
}

function createResizeOutline(): HTMLDivElement {
    const outline = document.createElement('div');
    outline.id = 'nodeResizeOutline';
    outline.style.cssText = 'position:fixed;box-sizing:border-box;border:2px dashed #1a73e8;pointer-events:none;z-index:1000';
    return outline;
}

// Rule: a drag of the grabbed side by d px (at 100% zoom) adds d to that dimension. The opposite side stays fixed in the outline;
// after the release the layout centres the node again, so the node may shift.
class ResizeDrag {
    private readonly startEvent: MouseEvent;
    private readonly grab: Grab;
    private readonly startBox: DOMRect;
    private readonly startSize: DOMRect;
    private readonly pixelsPerUnit: number;
    private readonly minimumText: { width: number; height: number };
    private readonly minimumHeight: number;
    private readonly outline = createResizeOutline();
    private readonly previousUserSelect = document.body.style.userSelect;
    private newHeight: number;
    private newWidth: number;
    private hasMoved = false;

    public constructor(startEvent: MouseEvent, grab: Grab) {
        this.startEvent = startEvent;
        this.grab = grab;
        this.startBox = grab.shape.getBoundingClientRect();
        this.startSize = grab.shape.getBBox();
        this.pixelsPerUnit = this.startBox.width / this.startSize.width;
        this.minimumText = measureMinimumTextArea(grab.nodeEl, this.pixelsPerUnit);
        this.minimumHeight = this.minimumText.height + (grab.isHexagon ? getHexagonPaddingHeight() : getNodePaddingHeight());
        // A shape smaller than the minimum snaps to the minimum in both dimensions, as the render does.
        this.newHeight = Math.max(this.minimumHeight, this.startSize.height);
        this.newWidth = Math.max(this.getMinimumWidth(this.newHeight), this.startSize.width);
    }

    // A hexagon's points add width in proportion to its height, so its minimum width depends on height.
    private getMinimumWidth(height: number): number {
        if (this.grab.isHexagon)
            return this.minimumText.width + getNodePaddingWidth() + getHexagonPointsWidthRatio() * height;
        return this.minimumText.width + getNodePaddingWidth();
    }

    public launch() {
        document.body.appendChild(this.outline);
        document.body.style.userSelect = 'none';
        NodeResizeState.getInstance().isResizing = true;
        this.renderOutline();
        document.addEventListener('mousemove', this.moveResize);
        document.addEventListener('mouseup', this.closeResize, { once: true });
    }

    private renderOutline() {
        const widthPx = this.newWidth * this.pixelsPerUnit;
        const heightPx = this.newHeight * this.pixelsPerUnit;
        this.outline.style.width = widthPx + 'px';
        this.outline.style.height = heightPx + 'px';
        this.outline.style.left = (this.grab.left ? this.startBox.right - widthPx : this.startBox.left) + 'px';
        this.outline.style.top = (this.grab.top ? this.startBox.bottom - heightPx : this.startBox.top) + 'px';
    }

    private moveResize = (event: MouseEvent) => {
        const movedX = (event.clientX - this.startEvent.clientX) / this.pixelsPerUnit;
        const movedY = (event.clientY - this.startEvent.clientY) / this.pixelsPerUnit;
        this.hasMoved = true;
        if (this.grab.bottom)
            this.newHeight = Math.max(this.minimumHeight, this.startSize.height + movedY);
        if (this.grab.top)
            this.newHeight = Math.max(this.minimumHeight, this.startSize.height - movedY);
        if (this.grab.right)
            this.newWidth = Math.max(this.getMinimumWidth(this.newHeight), this.startSize.width + movedX);
        if (this.grab.left)
            this.newWidth = Math.max(this.getMinimumWidth(this.newHeight), this.startSize.width - movedX);
        this.renderOutline();
    };

    private closeResize = () => {
        const state = NodeResizeState.getInstance();
        document.removeEventListener('mousemove', this.moveResize);
        this.outline.remove();
        document.body.style.userSelect = this.previousUserSelect;
        state.isResizing = false;
        if (!this.hasMoved)
            return;
        state.shouldSkipNextClick = true;
        setNodeSize(this.grab.id, Math.round(this.newWidth), Math.round(this.newHeight));
    };
}

function setResizeCursor(event: MouseEvent) {
    const isResizing = NodeResizeState.getInstance().isResizing;
    if (isResizing)
        return;
    const grab = findGrabAt(event.clientX, event.clientY);
    outputBox.style.cursor = grab ? getResizeCursor(grab) : '';
}

function launchResizeOnMouseDown(event: MouseEvent) {
    NodeResizeState.getInstance().shouldSkipNextClick = false;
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
    new ResizeDrag(event, grab).launch();
}

// The click after a resize must not select the node and re-render over the new size.
function blockClickAfterResize(event: MouseEvent) {
    const state = NodeResizeState.getInstance();
    if (!state.shouldSkipNextClick)
        return;
    state.shouldSkipNextClick = false;
    event.stopPropagation();
}

// ponytail: a class static block runs on import, so viewer.ts still installs these listeners by importing this file.
class NodeResizeListeners {
    private constructor() {}

    static {
        outputBox.addEventListener('mousemove', setResizeCursor);
        outputBox.addEventListener('mousedown', launchResizeOnMouseDown);
        outputBox.addEventListener('click', blockClickAfterResize, true);
    }
}
