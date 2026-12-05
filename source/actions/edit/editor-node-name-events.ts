import { validateTypedNodeName, renameNodeOrSubgraphToTypedName } from './editor-rename.ts';
import { isNodeNameBoxInvalid } from '../../views/inspector/node-inspector-name-check.ts';
import { nodeAlignRow, nodeNameInput } from '../../app/dom.ts';
import { state } from '../../app/state.ts';
import { setNodeAlignment, setNodeJustification } from './editor-node-align.ts';
import type { Alignment, Justification } from '../../model/node-align.ts';
import { getIsPointerPressed } from './editor-pointer-pressed.ts';

function setNodeAlignOnButtonClick(event: MouseEvent) {
    const button = (event.target as HTMLElement).closest('button');
    if (!button)
        return;
    const id = state.selectedEditorNodeId;
    if (!id)
        return;
    const { justification, alignment } = button.dataset;
    if (justification)
        setNodeJustification(id, justification as Justification);
    if (alignment)
        setNodeAlignment(id, alignment as Alignment);
}
function renameNodeOnCommitKey(event: KeyboardEvent) {
    const isCommitKey = event.key === 'Enter' || event.key === 'Tab';
    if (!isCommitKey)
        return;
    event.preventDefault();
    renameNodeOrSubgraphToTypedName();
}
function renameNodeAfterClick(id: string | null, text: string) {
    function renameNodeLater() {
        renameNodeOrSubgraphToTypedName(id, text);
    }
    function scheduleRenameAfterClick() {
        setTimeout(renameNodeLater);
    }
    document.addEventListener('pointerup', scheduleRenameAfterClick, { once: true });
}
// Click-away renames too; after a pointer press the rename waits for the click to land.
function renameNodeOnChange() {
    // A bad name stays in the box, so the user can fix it.
    const isNameBoxInvalid = isNodeNameBoxInvalid();
    if (isNameBoxInvalid)
        return;
    // const id = state.selectedEditorNodeId;
    const id = state.selectedEditorNodeId ?? state.selectedSubgraphId;
    const text = nodeNameInput.value;
    const isPointerPressed = getIsPointerPressed();
    if (isPointerPressed) {
        renameNodeAfterClick(id, text);
        return;
    }
    renameNodeOrSubgraphToTypedName(id, text);
}
export function addNodeNameEventListeners() {
    nodeAlignRow.addEventListener('click', setNodeAlignOnButtonClick);
    nodeNameInput.addEventListener('keydown', renameNodeOnCommitKey);
    nodeNameInput.addEventListener('input', validateTypedNodeName);
    nodeNameInput.addEventListener('change', renameNodeOnChange);
}
