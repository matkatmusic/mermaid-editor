import type { EditorView } from '@codemirror/view';

// Returns the word under a plain click, or null when the click is not on a word.
export function getClickedWord(event: MouseEvent, view: EditorView) {
    // A drag or Shift-click that selects text is not a plain click.
    if (!view.state.selection.main.empty)
        return null;
    // A click on empty space hits the line or the text area, not a word.
    const clickedOnEmptySpace = (event.target as HTMLElement).matches('.cm-line, .cm-content');
    if (clickedOnEmptySpace)
        return null;
    const position = view.posAtCoords({ x: event.clientX, y: event.clientY });
    if (position === null)
        return null;
    const word = view.state.wordAt(position);
    if (!word)
        return null;
    return view.state.sliceDoc(word.from, word.to);
}
