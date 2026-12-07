/* eslint-disable check-file/filename-naming-convention -- source-editor.ts and the test import source-editor-accessors.ts by this name, and a rename would edit files outside this job */
import { Compartment, EditorState } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

export abstract class SourceEditorAccessors extends EventTarget {
    protected abstract readonly view: EditorView;
    protected readonly readOnlyCompartment = new Compartment();

    public get selectionStart() {
        return this.view.state.selection.main.from;
    }

    public get selectionEnd() {
        return this.view.state.selection.main.to;
    }

    public setSelectionRange(start: number, end: number) {
        const length = this.view.state.doc.length;
        this.view.dispatch({ selection: { anchor: Math.min(start, length), head: Math.min(end, length) } });
    }

    public get readOnly() {
        return this.view.state.readOnly;
    }

    public set readOnly(isReadOnly: boolean) {
        this.view.dispatch({ effects: this.readOnlyCompartment.reconfigure(EditorState.readOnly.of(isReadOnly)) });
    }

    public get scrollTop() {
        return this.view.scrollDOM.scrollTop;
    }

    public set scrollTop(pixels: number) {
        this.view.scrollDOM.scrollTop = pixels;
    }

    public get scrollHeight() {
        return this.view.scrollDOM.scrollHeight;
    }

    public get clientHeight() {
        return this.view.scrollDOM.clientHeight;
    }

    // eslint-disable-next-line no-restricted-syntax -- focus mirrors the textarea method name that callers use
    public focus() {
        this.view.focus();
    }

    // A blurred textarea holds no page text selection, so the editor removes its own.
    // eslint-disable-next-line no-restricted-syntax -- blur mirrors the textarea method name that callers use
    public blur() {
        this.view.contentDOM.blur();
        const pageSelection = document.getSelection()!;
        const isSelectionInsideEditor = this.view.contentDOM.contains(pageSelection.anchorNode);
        if (isSelectionInsideEditor)
            pageSelection.removeAllRanges();
    }
}
