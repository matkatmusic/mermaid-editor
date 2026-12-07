import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeBox {
    textContent: string;
    title: string;
    hidden: boolean;
}

function createFakeBox(): FakeBox {
    return { textContent: "", title: "", hidden: false };
}

function createFakeDomModule() {
    return {
        copyFilePathBtn: createFakeBox(),
        currentFileName: createFakeBox(),
        decisionCounter: createFakeBox(),
        statusBox: createFakeBox(),
    };
}

function createFakeStateModule() {
    // return { state: { currentName: null as string | null, loadedPath: null as string | null } };
    const state = { currentName: null as string | null, loadedPath: null as string | null };
    return { getState: () => state };
}

async function loadFakesAndDiagramIo() {
    const fakeDom = await import("../../app/dom.ts") as unknown as ReturnType<typeof createFakeDomModule>;
    // const { state: fakeState } = await import("../../app/state.ts") as unknown as ReturnType<typeof createFakeStateModule>;
    const { getState } = await import("../../app/state.ts") as unknown as ReturnType<typeof createFakeStateModule>;
    const fakeState = getState();
    const diagramIo = await import("./diagramIo.ts");
    return { fakeDom, fakeState, diagramIo };
}

function waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function assertWriteDecisionCounterWritesCurrentAndTotal() {
    const { fakeDom, diagramIo } = await loadFakesAndDiagramIo();
    // Scenario: the counter box shows "current / total".  Step: show 3 of 7.
    diagramIo.writeDecisionCounter(3, 7);
    // Step: the box text is "3 / 7".
    assert.equal(fakeDom.decisionCounter.textContent, "3 / 7");
}

async function assertSetStatusWritesTextThenClearsItAfterTwoSeconds() {
    const { fakeDom, diagramIo } = await loadFakesAndDiagramIo();
    // Scenario: a status message shows at once and goes away by itself.  Step: set the status.
    diagramIo.setStatus("Saved a");
    // Step: the box shows the text at once.
    assert.equal(fakeDom.statusBox.textContent, "Saved a");
    // Step: after 2.1 seconds the box is empty.
    await waitMilliseconds(2100);
    assert.equal(fakeDom.statusBox.textContent, "");
}

async function assertOlderEqualMessageTimerDoesNotClearNewerMessage() {
    const { fakeDom, diagramIo } = await loadFakesAndDiagramIo();
    // Scenario: a second setStatus call cancels the timer of the first call.
    diagramIo.setStatus("Same");
    await waitMilliseconds(1500);
    diagramIo.setStatus("Same");
    // Step: after 1 more second the first timer would have fired. The text stays.
    await waitMilliseconds(1000);
    assert.equal(fakeDom.statusBox.textContent, "Same");
    // Step: after 1.2 more seconds the second timer fires. The text is empty.
    await waitMilliseconds(1200);
    assert.equal(fakeDom.statusBox.textContent, "");
}

async function assertLoadListShowsFileNameFromLoadedPathAndShowsCopyButton() {
    const { fakeDom, fakeState, diagramIo } = await loadFakesAndDiagramIo();
    // Scenario: with no current name, the file name is the last part of the loaded path.
    fakeState.currentName = null;
    fakeState.loadedPath = "/a/b/diagram.mmd";
    // Step: load the list.
    diagramIo.loadList();
    // Step: the name, the title, and the copy button show the path.
    assert.equal(fakeDom.currentFileName.textContent, "diagram.mmd");
    assert.equal(fakeDom.currentFileName.title, "/a/b/diagram.mmd");
    assert.equal(fakeDom.copyFilePathBtn.hidden, false);
}

async function assertLoadListHidesCopyButtonWhenNoPathIsLoaded() {
    const { fakeDom, fakeState, diagramIo } = await loadFakesAndDiagramIo();
    // Scenario: with no loaded path, the copy button is hidden.  Step: set no path and no name.
    fakeState.currentName = null;
    fakeState.loadedPath = null;
    // Step: load the list.
    diagramIo.loadList();
    // Step: the name is empty and the copy button is hidden.
    assert.equal(fakeDom.currentFileName.textContent, "");
    assert.equal(fakeDom.copyFilePathBtn.hidden, true);
}

function main() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../app/state.ts", createFakeStateModule);
    test("test_writeDecisionCounter_writes_current_and_total", assertWriteDecisionCounterWritesCurrentAndTotal);
    test("test_setStatus_writes_text_then_clears_it_after_two_seconds", assertSetStatusWritesTextThenClearsItAfterTwoSeconds);
    test("test_setStatus_older_equal_message_timer_does_not_clear_newer_message", assertOlderEqualMessageTimerDoesNotClearNewerMessage);
    test("test_loadList_shows_file_name_from_loaded_path_and_shows_copy_button", assertLoadListShowsFileNameFromLoadedPathAndShowsCopyButton);
    test("test_loadList_hides_copy_button_when_no_path_is_loaded", assertLoadListHidesCopyButtonWhenNoPathIsLoaded);
}

if (import.meta.main) {
    main();
}
