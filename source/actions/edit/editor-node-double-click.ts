import { blockMoveWhileNodeNameIsInvalid } from './editorRename.ts';
import { nodeTextInput, outputBox } from '../../app/dom.ts';
import { getNodeId } from '../../views/main-diagram/renderHelpers.ts';
import { isPointInsideLabelText } from '../../views/main-diagram/renderHelpersLabelText.ts';
import { selectEditorNode } from './editor-actions.ts';
import { resetNodeSize } from './editorNodeSize.ts';

// Decide "on the text" at the first press, because the first click moves the diagram.
class FirstPressMemory {
    private static instance = new FirstPressMemory();
    public firstPress: { nodeId: string; isOnText: boolean } | null = null;
    private constructor() {}
    public static getInstance(): FirstPressMemory {
        return FirstPressMemory.instance;
    }
}

function storeFirstPress(event: MouseEvent) {
    if (event.detail !== 1)
        return;
    const nodeEl = (event.target as HTMLElement).closest('g.node');
    if (!nodeEl)
        return;
    FirstPressMemory.getInstance().firstPress = { nodeId: getNodeId(nodeEl), isOnText: isPointInsideLabelText(nodeEl, event.clientX, event.clientY) };
}

function computeIsOnText(nodeEl: Element, event: MouseEvent): boolean {
    const memory = FirstPressMemory.getInstance();
    const rememberedPress = memory.firstPress;
    memory.firstPress = null;
    const nodeId = getNodeId(nodeEl);
    if (rememberedPress?.nodeId === nodeId)
        return rememberedPress.isOnText;
    return isPointInsideLabelText(nodeEl, event.clientX, event.clientY);
}

function selectNodeAndFocusText(nodeId: string) {
    selectEditorNode(nodeId);
    nodeTextInput.focus();
    nodeTextInput.select();
}

// Double click on the text opens the text editor; outside the text it resets the block size.
function openNodeTextEditor(event: MouseEvent) {
    const nodeEl = (event.target as HTMLElement).closest('g.node');
    if (!nodeEl)
        return;
    const isMoveRefused = blockMoveWhileNodeNameIsInvalid();
    if (isMoveRefused)
        return;
    const isOnText = computeIsOnText(nodeEl, event);
    if (!isOnText) {
        resetNodeSize(getNodeId(nodeEl));
        return;
    }
    selectNodeAndFocusText(getNodeId(nodeEl));
}

export function installNodeDoubleClickListeners() {
    outputBox.addEventListener('mousedown', storeFirstPress, true);
    outputBox.addEventListener('dblclick', openNodeTextEditor);
}
