// import { codeBox, diagramBox, nextDecisionBtn, outputBox, previousDecisionBtn, searchInput, zoomInBtn, zoomOutBtn } from '../../app/dom.ts';
// import { codeBox, isDiagramViewTarget, isTextBoxTarget } from '../../app/dom.ts';
import { isDiagramViewTarget, isTextBoxTarget } from '../../app/dom.ts';
import { removeNodesAndConnectParentsToChild, removeNodesAndDisconnectChild } from './editor-remove.ts';
// import { moveNodeToViewportCenter } from '../navigation/decision-nav.ts';
// import { state } from '../../app/state.ts';
// import { saveEditorViewState } from '../file/editor-view-state.ts';
// import { applyEditorSource, executeEditorAction, selectEditorNode } from './editor-actions.ts';
// import { executeEditorAction, selectEditorNode } from './editor-actions.ts';
// import { applyRemovalAndSelectNeighbor } from './editor-remove-select.ts';
// import { parseEditorGraph } from '../../model/editor-graph-parse.ts';
import { applyEditorRedo, applyEditorUndo } from './editor-history.ts';
import { getSelectedNodeIds } from './editor-multiselect.ts';
import { isCommandKeyHeld } from '../../model/key-names.ts';
// import { refuseMoveWhileNodeNameIsInvalid } from './editor-rename.ts';
// import { buildBlockRemovedSource, buildChoiceRemovedSource } from './editor-remove.ts';
// import { buildQuestionRemovedSource } from './editor-remove-question.ts';
// import { buildSourceWithNodesRemoved } from '../../model/source-edit.ts';
// import { refuseEditInPathView } from './path-view.ts';
// import { isNodeDrawn, refuseEditInPathView } from '../navigation/path-view.ts';
// import { refuseEditInPathView } from '../navigation/path-view.ts';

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
    // for (const id of selectedIds) {
    //   if (refuseEditInPathView('removeNode', id))
    //     return;
    // }
    // // const newSource = buildSourceWithNodesRemoved(selectedIds);
    // const newSource = buildSourceWithNodesRemoved(codeBox.value, selectedIds);
    // // Clear selection before committing so the saved metadata doesn't point at a removed node.
    // selectEditorNode(null);
    // // executeEditorAction(() => applyEditorSource(newSource));
    // const lastClickedId = selectedIds[selectedIds.length - 1];
    // executeEditorAction(() => applyRemovalAndSelectNeighbor(newSource, lastClickedId));
    // Command on macOS, Control on Windows and Linux.
    // const isCommandKey = event.metaKey || event.ctrlKey;
    const isCommandHeldOnDelete = isCommandKeyHeld(event);
    if (isCommandHeldOnDelete)
        removeNodesAndDisconnectChild(selectedIds);
    else
        removeNodesAndConnectParentsToChild(selectedIds);
}

function isUndoRedoKeyOutsideTextBox(event: KeyboardEvent): boolean {
    // if (!event.metaKey)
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
