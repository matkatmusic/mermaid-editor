import { state } from '../../app/state.ts';
import { applyEditorSource, executeEditorAction, selectEditorNode } from './editor-actions.ts';
import { codeBox } from '../../app/dom.ts';
import { render } from '../../views/main-diagram/render.ts';
import { updateHistoryButtons } from '../../views/header-bar/history-buttons.ts';

function applyHistoryEntry() {
  return applyEditorSource(state.editorHistory[state.editorHistoryIndex], { recordHistory: false });
}

export function applyEditorUndo() {
  if (state.editorHistoryIndex <= 0)
    return;
  state.editorHistoryIndex--;
  // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
  selectEditorNode(null);
  executeEditorAction(applyHistoryEntry);
}

function renderCodeBoxEdit() {
  resetEditorHistory(codeBox.value);
  render();
}
codeBox.addEventListener('input', renderCodeBoxEdit);

export function resetEditorHistory(text: string) {
  state.editorHistory = [text];
  state.editorHistoryIndex = 0;
  updateHistoryButtons();
  selectEditorNode(null);
}

export function applyEditorRedo() {
  if (state.editorHistoryIndex >= state.editorHistory.length - 1)
    return;
  state.editorHistoryIndex++;
  // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
  selectEditorNode(null);
  executeEditorAction(applyHistoryEntry);
}
