import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorSelection, EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { getClickedWord } from "./source-click.ts";

function createViewAndEvent(options: { selectionTo?: number; matchesEmptySpace?: boolean; position: number | null }) {
    const state = EditorState.create({ doc: "alpha beta", selection: EditorSelection.single(0, options.selectionTo ?? 0) });
    const view = { state, posAtCoords: () => options.position } as unknown as EditorView;
    const event = { clientX: 0, clientY: 0, target: { matches: () => options.matchesEmptySpace ?? false } } as unknown as MouseEvent;
    return { view, event };
}

function assertGetClickedWordReturnsTheWordAtTheClickPosition() {
    // Scenario: a plain click inside "beta".
    const { view, event } = createViewAndEvent({ position: 8 });
    assert.equal(getClickedWord(event, view), "beta");
}
test("test_getClickedWord_returns_the_word_at_the_click_position", assertGetClickedWordReturnsTheWordAtTheClickPosition);

function assertGetClickedWordReturnsNullWhenTextIsSelected() {
    // Scenario: a drag selected text, so the click is not a plain click.
    const { view, event } = createViewAndEvent({ selectionTo: 3, position: 8 });
    assert.equal(getClickedWord(event, view), null);
}
test("test_getClickedWord_returns_null_when_text_is_selected", assertGetClickedWordReturnsNullWhenTextIsSelected);

function assertGetClickedWordReturnsNullWhenTheClickHitsEmptySpace() {
    // Scenario: the click target is the line or the text area itself.
    const { view, event } = createViewAndEvent({ matchesEmptySpace: true, position: 8 });
    assert.equal(getClickedWord(event, view), null);
}
test("test_getClickedWord_returns_null_when_the_click_hits_empty_space", assertGetClickedWordReturnsNullWhenTheClickHitsEmptySpace);

function assertGetClickedWordReturnsNullWhenTheClickHasNoTextPosition() {
    // Scenario: the editor finds no text position under the mouse.
    const { view, event } = createViewAndEvent({ position: null });
    assert.equal(getClickedWord(event, view), null);
}
test("test_getClickedWord_returns_null_when_the_click_has_no_text_position", assertGetClickedWordReturnsNullWhenTheClickHasNoTextPosition);

function assertGetClickedWordReturnsNullWhenNoWordIsAtThePosition() {
    // Scenario: the position is in a space that holds no word, so the empty-word case gives no click word.
    const state = EditorState.create({ doc: "a  b" });
    const view = { state, posAtCoords: () => 2 } as unknown as EditorView;
    const event = { clientX: 0, clientY: 0, target: { matches: () => false } } as unknown as MouseEvent;
    assert.equal(getClickedWord(event, view), null);
}
test("test_getClickedWord_returns_null_when_no_word_is_at_the_position", assertGetClickedWordReturnsNullWhenNoWordIsAtThePosition);
