import { state } from '../../app/state.ts';
import { applyEditorSource, executeEditorAction, selectEditorNode } from './editor-actions.ts';
import { codeBox } from '../../app/dom.ts';
import { render } from '../../views/main-diagram/render.ts';
import { updateHistoryButtons } from '../../views/header-bar/history-buttons.ts';
import { buildSourceWithEmptyTextsNamed } from '../../model/label-code.ts';

declare const mermaid: import('mermaid').Mermaid;

function applyHistoryEntry() {
  return applyEditorSource(state.editorHistory[state.editorHistoryIndex], { recordHistory: false });
}

// export function applyEditorUndo() {
//   if (state.editorHistoryIndex <= 0)
//     return;
//   state.editorHistoryIndex--;
//   // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
//   selectEditorNode(null);
//   executeEditorAction(applyHistoryEntry);
// }
export function applyEditorUndo() {
  executeEditorAction(undoOneStep);
}

async function undoOneStep() {
  await commitTypingBurst();
  if (state.editorHistoryIndex <= 0)
    return;
  // state.editorHistoryIndex--;
  // Text that Mermaid cannot read has no step of its own: this Undo removes only that text.
  // const isReadable = await mermaid.parse(codeBox.value, { suppressErrors: true });
  const isReadable = await mermaid.parse(buildSourceWithEmptyTextsNamed(codeBox.value), { suppressErrors: true });
  if (isReadable)
    state.editorHistoryIndex--;
  // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
  selectEditorNode(null);
  await applyHistoryEntry();
}

const TYPING_BURST_END_MILLISECONDS = 1000;

function cancelTypingBurst() {
  clearTimeout(state.typingBurstTimer);
  state.typingBurstTimer = undefined;
}

// One undo step for all the keys of a burst, and only for text that Mermaid can read.
export async function commitTypingBurst() {
  if (state.typingBurstTimer === undefined)
    return;
  cancelTypingBurst();
  const text = codeBox.value;
  // const isReadable = await mermaid.parse(text, { suppressErrors: true });
  const isReadable = await mermaid.parse(buildSourceWithEmptyTextsNamed(text), { suppressErrors: true });
  // A key or a load during the check changes the text.
  if (codeBox.value !== text)
    return;
  if (!isReadable)
    return;
  if (text === state.editorHistory[state.editorHistoryIndex])
    return;
  state.editorHistory = state.editorHistory.slice(0, state.editorHistoryIndex + 1);
  state.editorHistory.push(text);
  state.editorHistoryIndex = state.editorHistory.length - 1;
  updateHistoryButtons();
}

function endTypingBurst() {
  executeEditorAction(commitTypingBurst);
}

function renderCodeBoxEdit() {
  // resetEditorHistory(codeBox.value);
  clearTimeout(state.typingBurstTimer);
  state.typingBurstTimer = setTimeout(endTypingBurst, TYPING_BURST_END_MILLISECONDS);
  selectEditorNode(null);
  render();
}
codeBox.addEventListener('input', renderCodeBoxEdit);

export function resetEditorHistory(text: string) {
  cancelTypingBurst();
  state.editorHistory = [text];
  state.editorHistoryIndex = 0;
  updateHistoryButtons();
  selectEditorNode(null);
}

// export function applyEditorRedo() {
//   if (state.editorHistoryIndex >= state.editorHistory.length - 1)
//     return;
//   state.editorHistoryIndex++;
//   // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
//   selectEditorNode(null);
//   executeEditorAction(applyHistoryEntry);
// }
export function applyEditorRedo() {
  executeEditorAction(redoOneStep);
}

async function redoOneStep() {
  await commitTypingBurst();
  if (state.editorHistoryIndex >= state.editorHistory.length - 1)
    return;
  state.editorHistoryIndex++;
  // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
  selectEditorNode(null);
  await applyHistoryEntry();
}
