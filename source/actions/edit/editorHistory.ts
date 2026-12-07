// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyEditorSource, executeEditorAction, selectEditorNode } from './editorActions.ts';
import { codeBox } from '../../app/dom.ts';
import { render } from '../../views/main-diagram/render.ts';
import { updateHistoryButtons } from '../../views/header-bar/historyButtons.ts';
import { buildSourceWithEmptyTextsNamed } from '../../model/labelCode.ts';

// declare const mermaid: import('mermaid').Mermaid;

function getMermaid(): import('mermaid').Mermaid {
    return (globalThis as unknown as { mermaid: import('mermaid').Mermaid }).mermaid;
}

function isTextReadable(text: string) {
    return getMermaid().parse(buildSourceWithEmptyTextsNamed(text), { suppressErrors: true });
}

function applyHistoryEntry() {
    const state = getState();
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
    executeEditorAction(applyUndoOneStep);
}

async function applyUndoOneStep() {
    const state = getState();
    await saveTypingBurstToEditorHistory();
    if (state.editorHistoryIndex <= 0)
        return;
    // state.editorHistoryIndex--;
    // Text that Mermaid cannot read has no step of its own: this Undo removes only that text.
    // const isReadable = await mermaid.parse(codeBox.value, { suppressErrors: true });
    // const isReadable = await mermaid.parse(buildSourceWithEmptyTextsNamed(codeBox.value), { suppressErrors: true });
    const isReadable = await isTextReadable(codeBox.value);
    if (isReadable)
        state.editorHistoryIndex--;
    // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
    selectEditorNode(null);
    await applyHistoryEntry();
}

// const TYPING_BURST_END_MILLISECONDS = 1000;

function getTypingBurstEndMilliseconds() {
    return 1000;
}

function clearTypingBurst() {
    const state = getState();
    clearTimeout(state.typingBurstTimer);
    state.typingBurstTimer = undefined;
}

// One undo step for all the keys of a burst, and only for text that Mermaid can read.
export async function saveTypingBurstToEditorHistory() {
    const state = getState();
    if (state.typingBurstTimer === undefined)
        return;
    clearTypingBurst();
    const text = codeBox.value;
    // const isReadable = await mermaid.parse(text, { suppressErrors: true });
    // const isReadable = await mermaid.parse(buildSourceWithEmptyTextsNamed(text), { suppressErrors: true });
    const isReadable = await isTextReadable(text);
    // A key or a load during the check changes the text.
    if (codeBox.value !== text)
        return;
    if (!isReadable)
        return;
    if (text === state.editorHistory[state.editorHistoryIndex])
        return;
    appendTextToEditorHistory(text);
}

function appendTextToEditorHistory(text: string) {
    const state = getState();
    state.editorHistory = state.editorHistory.slice(0, state.editorHistoryIndex + 1);
    state.editorHistory.push(text);
    state.editorHistoryIndex = state.editorHistory.length - 1;
    updateHistoryButtons();
}

function closeTypingBurst() {
    executeEditorAction(saveTypingBurstToEditorHistory);
}

function renderCodeBoxEdit() {
    const state = getState();
    // resetEditorHistory(codeBox.value);
    clearTimeout(state.typingBurstTimer);
    state.typingBurstTimer = setTimeout(closeTypingBurst, getTypingBurstEndMilliseconds());
    selectEditorNode(null);
    render();
}

class EditorHistoryEvents {
    private static instance = new EditorHistoryEvents();
    private constructor() {
        codeBox.addEventListener('input', renderCodeBoxEdit);
    }
    public static getInstance(): EditorHistoryEvents {
        return EditorHistoryEvents.instance;
    }
}

export function resetEditorHistory(text: string) {
    const state = getState();
    clearTypingBurst();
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
    executeEditorAction(applyRedoOneStep);
}

async function applyRedoOneStep() {
    const state = getState();
    await saveTypingBurstToEditorHistory();
    if (state.editorHistoryIndex >= state.editorHistory.length - 1)
        return;
    state.editorHistoryIndex++;
    // Clear selection before committing so the re-stamped metadata doesn't leak the current selection into the restored history entry.
    selectEditorNode(null);
    await applyHistoryEntry();
}
