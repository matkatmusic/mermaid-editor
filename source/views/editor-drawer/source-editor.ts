/* eslint-disable check-file/filename-naming-convention -- dom.ts, dom.test.ts and state.test.ts import source-editor.ts by this name, and a rename would edit files outside this job */
import { basicSetup, EditorView } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { Annotation, Compartment, EditorState, Prec, Transaction, type Extension } from '@codemirror/state';
// import { Decoration, keymap, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { keymap, lineNumbers, type BlockInfo, type ViewUpdate } from '@codemirror/view';
import { getClickedWord } from './sourceClick.ts';
import { SourceEditorAccessors } from './source-editor-accessors.ts';
import { removeTextSelectionAndPassKey } from './sourceEscapeKey.ts';
import { getFirstMatchOfChangedQuery } from './source-find-match.ts';
import { sourceHighlighting } from './source-highlight.ts';
import { selectedLineEffect, selectedLineField } from './source-selected-line.ts';
import { getChangedMiddleReplacement } from './sourceTextReplacement.ts';

// viewer.js is a plain script: the library's function getSelection(root) and window.getSelection are one global. This line replaces both.
// ponytail: valid only while the editor is not in a shadow root; load viewer.js in its own scope if another browser name breaks.
// window.getSelection = () => document.getSelection();

// const programWrite = Annotation.define<boolean>();

export class SourceEditor extends SourceEditorAccessors {
    private static readonly programWrite = Annotation.define<boolean>();
    protected readonly view: EditorView;
    private readonly basicSetupCompartment = new Compartment();

    public constructor(host: HTMLElement) {
        super();
        const initialText = host.textContent ?? '';
        host.textContent = '';
        const extensions = this.getExtensions();
        this.view = new EditorView({ doc: initialText, extensions, parent: host });
    }

    private getUpdateListenerExtensions(): Extension[] {
        const dispatchInputOnUpdate = (update: ViewUpdate) => this.dispatchInputForUserEdit(update);
        const selectFirstFindMatchOnUpdate = (update: ViewUpdate) => this.selectAndScrollToFirstFindMatch(update);
        return [EditorView.updateListener.of(dispatchInputOnUpdate), EditorView.updateListener.of(selectFirstFindMatchOnUpdate)];
    }

    private getExtensions(): Extension[] {
        return [
            // basicSetup,
            this.basicSetupCompartment.of(basicSetup),
            keymap.of([indentWithTab]),
            Prec.highest(keymap.of([{ key: 'Escape', run: removeTextSelectionAndPassKey }])),
            EditorView.lineWrapping,
            sourceHighlighting,
            selectedLineField,
            this.readOnlyCompartment.of(EditorState.readOnly.of(false)),
            ...this.getUpdateListenerExtensions(),
            // lineNumbers({ domEventHandlers: { click: (_view, line) => this.dispatchLineNumberClick(line) } }),
            lineNumbers({ domEventHandlers: { click: (_view, line) => this.dispatchLineNumberClick(line), mouseover: (_view, line, event) => this.dispatchLineNumberHover(line, event) } }),
            EditorView.domEventHandlers({ click: (event, view) => this.dispatchWordClick(event, view) }),
        ];
    }

    public get value() {
        return this.view.state.doc.toString();
    }

    public set value(text: string) {
        const oldText = this.value;
        const newText = this.view.state.toText(text).toString();
        if (newText === oldText)
            return;
        this.view.dispatch({
            changes: getChangedMiddleReplacement(oldText, newText),
            selection: { anchor: newText.length },
            annotations: [SourceEditor.programWrite.of(true), Transaction.addToHistory.of(false)],
        });
    }

    // The library keeps its undo steps in its basic setup: removing and adding it starts them again.
    public clearUndoHistory() {
        this.view.dispatch({ effects: this.basicSetupCompartment.reconfigure([]) });
        this.view.dispatch({ effects: this.basicSetupCompartment.reconfigure(basicSetup) });
    }

    public setScrollToLine(lineIndex: number) {
        const line = this.view.state.doc.line(lineIndex + 1);
        this.view.dispatch({ effects: EditorView.scrollIntoView(line.from, { y: 'start', yMargin: 0 }) });
    }

    public markSelectedLine(lineIndex: number) {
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
        const word = getClickedWord(event, view);
        if (word !== null)
            this.dispatchEvent(new CustomEvent('wordclick', { detail: word }));
        return false;
    }

    private dispatchInputForUserEdit(update: ViewUpdate) {
        if (!update.docChanged)
            return;
        let hasProgramWrite = false;
        for (const transaction of update.transactions) {
            const isProgramWrite = transaction.annotation(SourceEditor.programWrite) === true;
            if (isProgramWrite)
                hasProgramWrite = true;
        }
        if (hasProgramWrite)
            return;
        this.dispatchEvent(new Event('input'));
    }

    // A changed find text selects the first match and scrolls to it.
    private selectAndScrollToFirstFindMatch(update: ViewUpdate) {
        // A find text that the editor sets itself, for example on Cmd-F, must not move the cursor.
        const searchPanel = this.view.dom.querySelector('.cm-search');
        const isFindBoxFocused = searchPanel?.contains(document.activeElement) === true;
        if (!isFindBoxFocused)
            return;
        const match = getFirstMatchOfChangedQuery(update.state, update.startState);
        if (match === null)
            return;
        const { from, to } = match;
        this.view.dispatch({ selection: { anchor: from, head: to }, effects: EditorView.scrollIntoView(from, { y: 'start', yMargin: 0 }) });
    }
}
