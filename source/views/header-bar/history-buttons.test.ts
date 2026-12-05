import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const fakeUndoButton = { disabled: false };
const fakeRedoButton = { disabled: false };
const fakeState = { editorHistoryIndex: 0, editorHistory: ["a", "b", "c"] };

mock.module("../../app/dom.ts", () => ({
    editorUndoBtn: fakeUndoButton,
    editorRedoBtn: fakeRedoButton,
}));
mock.module("../../app/state.ts", () => ({ state: fakeState }));

const historyButtons = await import("./history-buttons.ts");

test("test_updateHistoryButtons_disables_undo_at_first_entry", () => {
    // Scenario: at the first history entry, undo is off and redo is on.
    fakeState.editorHistoryIndex = 0;
    historyButtons.updateHistoryButtons();
    assert.equal(fakeUndoButton.disabled, true);
    assert.equal(fakeRedoButton.disabled, false);
});

test("test_updateHistoryButtons_disables_redo_at_last_entry", () => {
    // Scenario: at the last history entry, redo is off and undo is on.
    fakeState.editorHistoryIndex = 2;
    historyButtons.updateHistoryButtons();
    assert.equal(fakeUndoButton.disabled, false);
    assert.equal(fakeRedoButton.disabled, true);
});

test("test_updateHistoryButtons_enables_both_in_the_middle", () => {
    // Scenario: in the middle of the history, both buttons are on.
    fakeState.editorHistoryIndex = 1;
    historyButtons.updateHistoryButtons();
    assert.equal(fakeUndoButton.disabled, false);
    assert.equal(fakeRedoButton.disabled, false);
});
