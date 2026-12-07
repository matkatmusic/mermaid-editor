import type { EditorGraph } from '../../model/editorTypes.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { encodeHtml, getTextHtml } from './phoneTextHtml.ts';

// The arrow at the left of a button points down at the node under the button.
// export const BUTTON_ARROW_HTML = '<i class="phone-button-arrow"></i>';
export function getButtonArrowHtml() {
    return '<i class="phone-button-arrow"></i>';
}

// A node with a note has a mark above it; a tap on the mark opens the note above the mark.
// function buildNoteAreaHtml(nodeId: string, graph: EditorGraph) {
export function buildNoteParts(nodeId: string, graph: EditorGraph) {
    const note = graph.nodes.get(nodeId)?.note;
    if (!note)
    // return '';
        return undefined;
    const state = getState();
    const key = `${state.loadedPath}|note:${nodeId}`;
    const isOpen = state.phoneOpenKeys.has(key);
    const text = isOpen ? 'hide' : 'note';
    // const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}">${text}</button>`;
    // const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}"><span>${text}</span></button>`;
    const mark = `<button type="button" class="phone-undo phone-side-badge phone-note-mark" data-open-toggle="${encodeHtml(key)}" data-note-of="${nodeId}">${getButtonArrowHtml()}<span>${text}</span></button>`;
    const noteBox = isOpen ? `<div class="phone-note" data-note-of="${nodeId}">${getTextHtml(note)}</div>` : '';
    // return `<div class="phone-note-area"><div class="phone-side-badges">${mark}</div>${noteBox}</div>`;
    return { mark, noteBox };
}

// The note of a choice sits in the cell of the choice.
function buildNoteAreaHtml(nodeId: string, graph: EditorGraph) {
    const noteParts = buildNoteParts(nodeId, graph);
    if (!noteParts)
        return '';
    return `<div class="phone-note-area">${noteParts.noteBox}<div class="phone-side-badges">${noteParts.mark}</div></div>`;
}

// A choice and its note share one cell, so the note is as wide as the choice.
export function addChoiceNote(buttonHtml: string, choiceId: string, flex: string, graph: EditorGraph) {
    const noteAreaHtml = buildNoteAreaHtml(choiceId, graph);
    if (!noteAreaHtml)
        return buttonHtml;
    // return `<div class="phone-choice-cell" style="flex:${flex}">${buttonHtml}${noteAreaHtml}</div>`;
    return `<div class="phone-choice-cell" style="flex:${flex}">${noteAreaHtml}${buttonHtml}</div>`;
}
