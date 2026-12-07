import type { EditorView } from '@codemirror/view';

// Runs before the library's Escape, which would take the key to remove the text selection.
export function removeTextSelectionAndPassKey(view: EditorView) {
    view.dispatch({ selection: { anchor: view.state.selection.main.head } });
    return false;
}
