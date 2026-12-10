import { nodeInspector, outputBox } from '../../app/dom.ts';

class InspectorResizeState {
    private static readonly instance: InspectorResizeState = new InspectorResizeState();
    public extraHeight = 0;

    private constructor() {
        const nodeInspectorResizeHandle = document.getElementById('nodeInspectorResizeHandle')!;
        nodeInspectorResizeHandle.addEventListener('mousedown', initInspectorResizeDrag);
    }

    public static getInstance(): InspectorResizeState {
        return InspectorResizeState.instance;
    }
}

export function applyInspectorExtraHeight() {
    const maxShareOfViewArea = 0.5;
    const inspectorResizeState = InspectorResizeState.getInstance();
    const sharedHeight = outputBox.getBoundingClientRect().height + nodeInspector.getBoundingClientRect().height;
    nodeInspector.style.height = '';
    const naturalHeight = nodeInspector.getBoundingClientRect().height;
    const maxExtraHeight = Math.max(0, sharedHeight * maxShareOfViewArea - naturalHeight);
    inspectorResizeState.extraHeight = Math.min(inspectorResizeState.extraHeight, maxExtraHeight);
    if (inspectorResizeState.extraHeight > 0)
        nodeInspector.style.height = `${naturalHeight + inspectorResizeState.extraHeight}px`;
}

function initInspectorResizeDrag(event: MouseEvent) {
    event.preventDefault();
    const startY = event.clientY;
    const startExtraHeight = InspectorResizeState.getInstance().extraHeight;
    function moveInspectorTopEdgeWithMouse(moveEvent: MouseEvent) {
        InspectorResizeState.getInstance().extraHeight = Math.max(0, startExtraHeight + startY - moveEvent.clientY);
        applyInspectorExtraHeight();
    }
    function stopInspectorResizeDrag() {
        document.removeEventListener('mousemove', moveInspectorTopEdgeWithMouse);
        document.removeEventListener('mouseup', stopInspectorResizeDrag);
    }
    document.addEventListener('mousemove', moveInspectorTopEdgeWithMouse);
    document.addEventListener('mouseup', stopInspectorResizeDrag);
}
