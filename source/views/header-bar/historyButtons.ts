import { editorRedoBtn, editorUndoBtn } from '../../app/dom.ts';
import { state } from '../../app/state.ts';

export function updateHistoryButtons() {
    editorUndoBtn.disabled = state.editorHistoryIndex <= 0;
    editorRedoBtn.disabled = state.editorHistoryIndex >= state.editorHistory.length - 1;
}
