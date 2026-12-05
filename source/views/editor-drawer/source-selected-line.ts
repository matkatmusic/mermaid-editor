import { EditorState, StateEffect, StateField, Transaction } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';

export const selectedLineEffect = StateEffect.define<number>();

function buildSelectedLineDecorations(editorState: EditorState, lineIndex: number) {
    if (lineIndex === -1)
        return Decoration.none;
    const line = editorState.doc.line(lineIndex + 1);
    return Decoration.set([Decoration.line({ class: 'cm-selectedNodeLine' }).range(line.from)]);
}

function updateSelectedLineDecorations(decorations: DecorationSet, transaction: Transaction) {
    for (const effect of transaction.effects) {
        const isSelectedLineEffect = effect.is(selectedLineEffect);
        if (isSelectedLineEffect)
            return buildSelectedLineDecorations(transaction.state, effect.value);
    }
    const mappedDecorations = decorations.map(transaction.changes);
    return mappedDecorations;
}

export const selectedLineField = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update: updateSelectedLineDecorations,
    provide: (field) => EditorView.decorations.from(field),
});
