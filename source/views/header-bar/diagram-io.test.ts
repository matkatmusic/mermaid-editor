import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeBox {
    textContent: string;
    title: string;
    hidden: boolean;
}

const fakeStatusBox: FakeBox = { textContent: "", title: "", hidden: false };
const fakeDecisionCounter: FakeBox = { textContent: "", title: "", hidden: false };
const fakeCurrentFileName: FakeBox = { textContent: "", title: "", hidden: false };
const fakeCopyFilePathBtn: FakeBox = { textContent: "", title: "", hidden: false };
const fakeState = { currentName: null as string | null, loadedPath: null as string | null };

mock.module("../../app/dom.ts", () => ({
    copyFilePathBtn: fakeCopyFilePathBtn,
    currentFileName: fakeCurrentFileName,
    decisionCounter: fakeDecisionCounter,
    statusBox: fakeStatusBox,
}));
mock.module("../../app/state.ts", () => ({ state: fakeState }));

const diagramIo = await import("./diagram-io.ts");

function waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

test("test_writeDecisionCounter_writes_current_and_total", () => {
    // Scenario: the counter box shows "current / total".  Step: show 3 of 7.
    diagramIo.writeDecisionCounter(3, 7);
    // Step: the box text is "3 / 7".
    assert.equal(fakeDecisionCounter.textContent, "3 / 7");
});

test("test_setStatus_writes_text_then_clears_it_after_two_seconds", async () => {
    // Scenario: a status message shows at once and goes away by itself.  Step: set the status.
    diagramIo.setStatus("Saved a");
    // Step: the box shows the text at once.
    assert.equal(fakeStatusBox.textContent, "Saved a");
    // Step: after 2.1 seconds the box is empty.
    await waitMilliseconds(2100);
    assert.equal(fakeStatusBox.textContent, "");
});

test("test_setStatus_older_equal_message_timer_does_not_clear_newer_message", async () => {
    // Scenario: a second setStatus call cancels the timer of the first call.  Step: set the same text, wait 1.5 seconds, set the same text again.
    diagramIo.setStatus("Same");
    await waitMilliseconds(1500);
    diagramIo.setStatus("Same");
    // Step: after 1 more second the first timer would have fired. The text stays.
    await waitMilliseconds(1000);
    assert.equal(fakeStatusBox.textContent, "Same");
    // Step: after 1.2 more seconds the second timer fires. The text is empty.
    await waitMilliseconds(1200);
    assert.equal(fakeStatusBox.textContent, "");
});

test("test_loadList_shows_file_name_from_loaded_path_and_shows_copy_button", () => {
    // Scenario: with no current name, the file name comes from the last part of the loaded path.  Step: set a loaded path and no name.
    fakeState.currentName = null;
    fakeState.loadedPath = "/a/b/diagram.mmd";
    // Step: load the list.
    diagramIo.loadList();
    // Step: the name, the title, and the copy button show the path.
    assert.equal(fakeCurrentFileName.textContent, "diagram.mmd");
    assert.equal(fakeCurrentFileName.title, "/a/b/diagram.mmd");
    assert.equal(fakeCopyFilePathBtn.hidden, false);
});

test("test_loadList_hides_copy_button_when_no_path_is_loaded", () => {
    // Scenario: with no loaded path, the copy button is hidden.  Step: set no path and no name.
    fakeState.currentName = null;
    fakeState.loadedPath = null;
    // Step: load the list.
    diagramIo.loadList();
    // Step: the name is empty and the copy button is hidden.
    assert.equal(fakeCurrentFileName.textContent, "");
    assert.equal(fakeCopyFilePathBtn.hidden, true);
});
