import { nodeLevelSelect, nodeNotesInput } from '../../app/dom.ts';
import { selectEditorNode } from './editorActions.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { updateNodeLevel, updateNodeNote } from './editorCommit.ts';
import { getIsPointerPressed } from './editorPointerPressed.ts';

function writeNodeNoteOnChange() {
    const state = getState();
    const id = state.selectedEditorNodeId;
    const text = nodeNotesInput.value.trim();
    const isPointerPressed = getIsPointerPressed();
    if (!isPointerPressed) {
        updateNodeNote(id, text);
        return;
    }
    function scheduleNoteCommitAfterClick() {
        setTimeout(updateNodeNote, 0, id, text);
    }
    document.addEventListener('pointerup', scheduleNoteCommitAfterClick, { once: true });
}
function writeNodeNoteOnEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter')
        return;
    if (event.shiftKey)
        return;
    event.preventDefault();
    updateNodeNote();
}
function writeNodeLevelOnChange() {
    updateNodeLevel();
}
function clearSelectionOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape')
        return;
    if (event.defaultPrevented)
        return;
    selectEditorNode(null);
}
export function registerNodeNoteEvents() {
    nodeNotesInput.addEventListener('change', writeNodeNoteOnChange);
    nodeNotesInput.addEventListener('keydown', writeNodeNoteOnEnter);
    nodeLevelSelect.addEventListener('change', writeNodeLevelOnChange);
    document.addEventListener('keydown', clearSelectionOnEscape);
}
