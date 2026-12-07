import { EditorState, StateEffect, StateField, Transaction, type Range } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';

function buildSelectedLineDecorations(editorState: EditorState, lineIndex: number) {
    if (lineIndex === -1)
        return Decoration.none;
    const line = editorState.doc.line(lineIndex + 1);
    return Decoration.set([Decoration.line({ class: 'cm-selectedNodeLine' }).range(line.from)]);
}

function computeDecorationsMappedThroughChanges(decorations: DecorationSet, transaction: Transaction) {
    const mappedRanges: Range<Decoration>[] = [];
    function pushMappedRange(from: number, _to: number, decoration: Decoration) {
        const mappedFrom = transaction.changes.mapPos(from, decoration.startSide, decoration.mapMode);
        if (mappedFrom !== null)
            mappedRanges.push(decoration.range(mappedFrom));
    }
    decorations.between(0, transaction.startState.doc.length, pushMappedRange);
    return Decoration.set(mappedRanges);
}

export class SelectedLineState {
    private static instance: SelectedLineState | null = null;
    public readonly effect = StateEffect.define<number>();
    public readonly field = StateField.define<DecorationSet>({
        create: () => Decoration.none,
        update: (decorations, transaction) => this.updateDecorations(decorations, transaction),
        provide: (field) => EditorView.decorations.from(field),
    });

    private constructor() {}

    public static getInstance(): SelectedLineState {
        if (SelectedLineState.instance === null) {
            SelectedLineState.instance = new SelectedLineState();
        }
        return SelectedLineState.instance;
    }

    private updateDecorations(decorations: DecorationSet, transaction: Transaction) {
        for (const effect of transaction.effects) {
            const isSelectedLineEffect = effect.is(this.effect);
            if (isSelectedLineEffect)
                return buildSelectedLineDecorations(transaction.state, effect.value);
        }
        return computeDecorationsMappedThroughChanges(decorations, transaction);
    }
}
