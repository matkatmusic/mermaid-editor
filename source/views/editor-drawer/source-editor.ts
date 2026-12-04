import { basicSetup, EditorView } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { getSearchQuery } from '@codemirror/search';
import { Annotation, Compartment, EditorState, Prec, StateEffect, StateField, Transaction } from '@codemirror/state';
// import { Decoration, keymap, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { Decoration, keymap, lineNumbers, type BlockInfo, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { countCommonEndCharacters, countCommonStartCharacters } from './common-text.ts';
import { sourceHighlighting } from './source-highlight.ts';

// viewer.js is a plain script: the library's function getSelection(root) and window.getSelection are one global. This line replaces both.
// ponytail: valid only while the editor is not in a shadow root; load viewer.js in its own scope if another browser name breaks.
// window.getSelection = () => document.getSelection();

const programWrite = Annotation.define<boolean>();
const selectedLineEffect = StateEffect.define<number>();

function buildSelectedLineDecorations(editorState: EditorState, lineIndex: number) {
    if (lineIndex === -1)
        return Decoration.none;
    const line = editorState.doc.line(lineIndex + 1);
    return Decoration.set([Decoration.line({ class: 'cm-selectedNodeLine' }).range(line.from)]);
}

function updateSelectedLineDecorations(decorations: DecorationSet, transaction: Transaction) {
    for (const effect of transaction.effects) {
        if (effect.is(selectedLineEffect))
            return buildSelectedLineDecorations(transaction.state, effect.value);
    }
    return decorations.map(transaction.changes);
}

const selectedLineField = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update: updateSelectedLineDecorations,
    provide: (field) => EditorView.decorations.from(field),
});

// Runs before the library's Escape, which would take the key to remove the text selection.
function removeTextSelectionAndPassKey(view: EditorView) {
    view.dispatch({ selection: { anchor: view.state.selection.main.head } });
    return false;
}

export class SourceEditor extends EventTarget {
    private readonly view: EditorView;
    private readonly readOnlyCompartment = new Compartment();
    private readonly basicSetupCompartment = new Compartment();

    constructor(host: HTMLElement) {
        super();
        const initialText = host.textContent ?? '';
        host.textContent = '';
        const extensions = [
            // basicSetup,
            this.basicSetupCompartment.of(basicSetup),
            keymap.of([indentWithTab]),
            Prec.highest(keymap.of([{ key: 'Escape', run: removeTextSelectionAndPassKey }])),
            EditorView.lineWrapping,
            sourceHighlighting,
            selectedLineField,
            this.readOnlyCompartment.of(EditorState.readOnly.of(false)),
            EditorView.updateListener.of((update) => this.dispatchInputForUserEdit(update)),
            EditorView.updateListener.of((update) => this.scrollToFirstFindMatch(update)),
            // lineNumbers({ domEventHandlers: { click: (_view, line) => this.dispatchLineNumberClick(line) } }),
            lineNumbers({ domEventHandlers: { click: (_view, line) => this.dispatchLineNumberClick(line), mouseover: (_view, line, event) => this.dispatchLineNumberHover(line, event) } }),
            EditorView.domEventHandlers({ click: (event, view) => this.dispatchWordClick(event, view) }),
        ];
        this.view = new EditorView({ doc: initialText, extensions, parent: host });
    }

    get value() {
        return this.view.state.doc.toString();
    }

    // Only the changed middle is replaced: a whole-text replace corrupts the text on the next undo.
    set value(text: string) {
        const oldText = this.value;
        const newText = this.view.state.toText(text).toString();
        if (newText === oldText)
            return;
        const commonStart = countCommonStartCharacters(oldText, newText);
        const commonEnd = countCommonEndCharacters(oldText.slice(commonStart), newText.slice(commonStart));
        this.view.dispatch({
            changes: { from: commonStart, to: oldText.length - commonEnd, insert: newText.slice(commonStart, newText.length - commonEnd) },
            selection: { anchor: newText.length },
            annotations: [programWrite.of(true), Transaction.addToHistory.of(false)],
        });
    }

    // The library keeps its undo steps in its basic setup: removing and adding it starts them again.
    clearUndoHistory() {
        this.view.dispatch({ effects: this.basicSetupCompartment.reconfigure([]) });
        this.view.dispatch({ effects: this.basicSetupCompartment.reconfigure(basicSetup) });
    }

    get selectionStart() {
        return this.view.state.selection.main.from;
    }

    get selectionEnd() {
        return this.view.state.selection.main.to;
    }

    setSelectionRange(start: number, end: number) {
        const length = this.view.state.doc.length;
        this.view.dispatch({ selection: { anchor: Math.min(start, length), head: Math.min(end, length) } });
    }

    get readOnly() {
        return this.view.state.readOnly;
    }

    set readOnly(isReadOnly: boolean) {
        this.view.dispatch({ effects: this.readOnlyCompartment.reconfigure(EditorState.readOnly.of(isReadOnly)) });
    }

    get scrollTop() {
        return this.view.scrollDOM.scrollTop;
    }

    set scrollTop(pixels: number) {
        this.view.scrollDOM.scrollTop = pixels;
    }

    get scrollHeight() {
        return this.view.scrollDOM.scrollHeight;
    }

    get clientHeight() {
        return this.view.scrollDOM.clientHeight;
    }

    focus() {
        this.view.focus();
    }

    // A blurred textarea holds no page text selection, so the editor removes its own.
    blur() {
        this.view.contentDOM.blur();
        const pageSelection = document.getSelection()!;
        if (this.view.contentDOM.contains(pageSelection.anchorNode))
            pageSelection.removeAllRanges();
    }

    setScrollToLine(lineIndex: number) {
        const line = this.view.state.doc.line(lineIndex + 1);
        this.view.dispatch({ effects: EditorView.scrollIntoView(line.from, { y: 'start', yMargin: 0 }) });
    }

    markSelectedLine(lineIndex: number) {
        this.view.dispatch({ effects: selectedLineEffect.of(lineIndex) });
    }

    private dispatchLineNumberClick(line: BlockInfo) {
        this.dispatchEvent(new CustomEvent('linenumberclick', { detail: line.from }));
        return false;
    }

    private dispatchLineNumberHover(line: BlockInfo, event: Event) {
        const numberElement = (event.target as HTMLElement).closest('.cm-gutterElement');
        // The mouse can be over the column below the last line number.
        if (numberElement)
            this.dispatchEvent(new CustomEvent('linenumberhover', { detail: { lineStart: line.from, numberElement } }));
        return false;
    }

    private dispatchWordClick(event: MouseEvent, view: EditorView) {
        // A drag or Shift-click that selects text is not a plain click.
        if (!view.state.selection.main.empty)
            return false;
        // A click on empty space hits the line or the text area, not a word.
        if ((event.target as HTMLElement).matches('.cm-line, .cm-content'))
            return false;
        const position = view.posAtCoords({ x: event.clientX, y: event.clientY });
        if (position === null)
            return false;
        const word = view.state.wordAt(position);
        if (word)
            this.dispatchEvent(new CustomEvent('wordclick', { detail: view.state.sliceDoc(word.from, word.to) }));
        return false;
    }

    private dispatchInputForUserEdit(update: ViewUpdate) {
        if (!update.docChanged)
            return;
        if (update.transactions.some((transaction) => transaction.annotation(programWrite)))
            return;
        this.dispatchEvent(new Event('input'));
    }

    // The find box only marks its matches, so a changed find text selects the first match and scrolls to it.
    private scrollToFirstFindMatch(update: ViewUpdate) {
        // A find text that the editor sets itself, for example on Cmd-F, must not move the cursor.
        if (!this.view.dom.querySelector('.cm-search')?.contains(document.activeElement))
            return;
        const query = getSearchQuery(update.state);
        const oldQuery = getSearchQuery(update.startState);
        const queryKey = String([query.search, query.caseSensitive, query.regexp, query.wholeWord]);
        if (queryKey === String([oldQuery.search, oldQuery.caseSensitive, oldQuery.regexp, oldQuery.wholeWord]))
            return;
        if (!query.valid)
            return;
        const match = query.getCursor(update.state).next();
        if (match.done)
            return;
        const { from, to } = match.value;
        this.view.dispatch({ selection: { anchor: from, head: to }, effects: EditorView.scrollIntoView(from, { y: 'start', yMargin: 0 }) });
    }
}
