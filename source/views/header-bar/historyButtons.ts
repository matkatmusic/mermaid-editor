import { editorRedoBtn, editorUndoBtn } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';

export function updateHistoryButtons() {
    const state = getState();
    editorUndoBtn.disabled = state.editorHistoryIndex <= 0;
    editorRedoBtn.disabled = state.editorHistoryIndex >= state.editorHistory.length - 1;
}
