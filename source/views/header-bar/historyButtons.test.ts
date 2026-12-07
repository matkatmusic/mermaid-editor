import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeHistoryObjects {
    fakeUndoButton: { disabled: boolean };
    fakeRedoButton: { disabled: boolean };
    fakeState: { editorHistoryIndex: number; editorHistory: string[] };
}

function createFakeHistoryObjects(): FakeHistoryObjects {
    return {
        fakeUndoButton: { disabled: false },
        fakeRedoButton: { disabled: false },
        fakeState: { editorHistoryIndex: 0, editorHistory: ["a", "b", "c"] },
    };
}

function createFakeDomModule(fakes: FakeHistoryObjects) {
    return {
        editorUndoBtn: fakes.fakeUndoButton,
        editorRedoBtn: fakes.fakeRedoButton,
    };
}

function getFakeState(fakes: FakeHistoryObjects) {
    return fakes.fakeState;
}

function createFakeStateModule(fakes: FakeHistoryObjects) {
    // return { state: fakes.fakeState };
    return { getState: getFakeState.bind(null, fakes) };
}

async function assertUpdateHistoryButtonsDisablesUndoAtFirstEntry(fakes: FakeHistoryObjects) {
    // Scenario: at the first history entry, undo is off and redo is on.
    const historyButtons = await import("./historyButtons.ts");
    fakes.fakeState.editorHistoryIndex = 0;
    historyButtons.updateHistoryButtons();
    assert.equal(fakes.fakeUndoButton.disabled, true);
    assert.equal(fakes.fakeRedoButton.disabled, false);
}

async function assertUpdateHistoryButtonsDisablesRedoAtLastEntry(fakes: FakeHistoryObjects) {
    // Scenario: at the last history entry, redo is off and undo is on.
    const historyButtons = await import("./historyButtons.ts");
    fakes.fakeState.editorHistoryIndex = 2;
    historyButtons.updateHistoryButtons();
    assert.equal(fakes.fakeUndoButton.disabled, false);
    assert.equal(fakes.fakeRedoButton.disabled, true);
}

async function assertUpdateHistoryButtonsEnablesBothInTheMiddle(fakes: FakeHistoryObjects) {
    // Scenario: in the middle of the history, both buttons are on.
    const historyButtons = await import("./historyButtons.ts");
    fakes.fakeState.editorHistoryIndex = 1;
    historyButtons.updateHistoryButtons();
    assert.equal(fakes.fakeUndoButton.disabled, false);
    assert.equal(fakes.fakeRedoButton.disabled, false);
}

function main() {
    const fakes = createFakeHistoryObjects();
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakes));
    mock.module("../../app/state.ts", createFakeStateModule.bind(null, fakes));
    test("test_updateHistoryButtons_disables_undo_at_first_entry", assertUpdateHistoryButtonsDisablesUndoAtFirstEntry.bind(null, fakes));
    test("test_updateHistoryButtons_disables_redo_at_last_entry", assertUpdateHistoryButtonsDisablesRedoAtLastEntry.bind(null, fakes));
    test("test_updateHistoryButtons_enables_both_in_the_middle", assertUpdateHistoryButtonsEnablesBothInTheMiddle.bind(null, fakes));
}

if (import.meta.main) {
    main();
}
