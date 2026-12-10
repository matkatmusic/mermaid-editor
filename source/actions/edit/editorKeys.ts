import { isDiagramViewTarget, isTextBoxTarget } from '../../app/dom.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from './editorRemove.ts';
import { applyEditorRedo, applyEditorUndo } from './editorHistory.ts';
import { getSelectedNodeIds } from './editorMultiselect.ts';
import { isCommandKeyHeld } from '../../model/keyNames.ts';

function getSelectedIdsForDeleteKey(event: KeyboardEvent): string[] {
    const isDeleteKey = event.key === 'Delete' || event.key === 'Backspace';
    if (!isDeleteKey)
        return [];
    const isDiagramTarget = isDiagramViewTarget(event.target);
    if (!isDiagramTarget)
        return [];
    return [...getSelectedNodeIds()];
}

function removeSelectedNodesOnDeleteKey(event: KeyboardEvent) {
    const selectedIds = getSelectedIdsForDeleteKey(event);
    if (!selectedIds.length)
        return;
    event.preventDefault();
    // // One refused node stops the whole delete.
    const isCommandHeldOnDelete = isCommandKeyHeld(event);
    if (isCommandHeldOnDelete)
        removeNodesAndDisconnectChild(selectedIds);
    else
        removeNodesAndConnectParentsToChild(selectedIds);
}

function isUndoRedoKeyOutsideTextBox(event: KeyboardEvent): boolean {
    const isCommandHeld = isCommandKeyHeld(event);
    if (!isCommandHeld)
        return false;
    const isZKey = event.key.toLowerCase() === 'z';
    if (!isZKey)
        return false;
    const isTextBox = isTextBoxTarget(event.target);
    return !isTextBox;
}

function applyUndoRedoOnCmdZ(event: KeyboardEvent) {
    const isUndoRedoKey = isUndoRedoKeyOutsideTextBox(event);
    if (!isUndoRedoKey)
        return;
    event.preventDefault();
    if (event.shiftKey)
        applyEditorRedo();
    else
        applyEditorUndo();
}

// ponytail: a class static block runs on import, so editor-events.ts still loads these listeners by importing this file.
class EditorKeyListeners {
    static {
        document.addEventListener('keydown', removeSelectedNodesOnDeleteKey);
        document.addEventListener('keydown', applyUndoRedoOnCmdZ);
    }
}
