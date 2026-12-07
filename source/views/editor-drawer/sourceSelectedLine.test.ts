import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState } from "@codemirror/state";
import { SelectedLineState } from "./sourceSelectedLine.ts";

function getDecoratedLineStarts(editorState: EditorState): number[] {
    const lineStarts: number[] = [];
    function collectLineStart(from: number): void {
        lineStarts.push(from);
    }
    editorState.field(SelectedLineState.getInstance().field).between(0, editorState.doc.length, collectLineStart);
    return lineStarts;
}

function assertEffectMarksLineWithThatIndex(): void {
    // An effect with a line index marks that line.
    const selectedLineState = SelectedLineState.getInstance();
    const startState = EditorState.create({ doc: "aa\nbb\ncc", extensions: [selectedLineState.field] });
    const markedState = startState.update({ effects: selectedLineState.effect.of(1) }).state;
    assert.deepEqual(getDecoratedLineStarts(markedState), [3]);
}

function assertMinusOneClearsTheMark(): void {
    // The index -1 removes the mark.
    const selectedLineState = SelectedLineState.getInstance();
    const startState = EditorState.create({ doc: "aa\nbb", extensions: [selectedLineState.field] });
    const markedState = startState.update({ effects: selectedLineState.effect.of(0) }).state;
    const clearedState = markedState.update({ effects: selectedLineState.effect.of(-1) }).state;
    assert.deepEqual(getDecoratedLineStarts(clearedState), []);
}

function assertMarkMovesWhenTextIsInsertedBeforeIt(): void {
    // Text added above the marked line moves the mark with the line.
    const selectedLineState = SelectedLineState.getInstance();
    const startState = EditorState.create({ doc: "aa\nbb", extensions: [selectedLineState.field] });
    const markedState = startState.update({ effects: selectedLineState.effect.of(1) }).state;
    const editedState = markedState.update({ changes: { from: 0, insert: "xx\n" } }).state;
    assert.deepEqual(getDecoratedLineStarts(editedState), [6]);
}

test("test_selectedLineEffect_marks_the_line_with_that_index", assertEffectMarksLineWithThatIndex);

test("test_selectedLineEffect_with_minus_one_clears_the_mark", assertMinusOneClearsTheMark);

test("test_selectedLineField_moves_the_mark_when_text_is_inserted_before_it", assertMarkMovesWhenTextIsInsertedBeforeIt);
