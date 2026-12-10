import { expect, mock, test } from "bun:test";
import { createFakeDomModule, createFakeEditorHistoryModule, createFakeRenderModule, createFakeStateModule, loadFreshHarness } from "./diagramWatcherFakes.ts";

async function loadFreshHarnessWithFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../app/state.ts", createFakeStateModule);
    mock.module("../../views/main-diagram/render.ts", createFakeRenderModule);
    mock.module("../edit/editorHistory.ts", createFakeEditorHistoryModule);
    return loadFreshHarness();
}

async function assertSecondWatcherReplacesFirst() {
    // Scenario: a second watcher replaces the first.
    const harness = await loadFreshHarnessWithFakeModules();
    const firstSource = harness.createStartedWatcher();
    const secondSource = harness.createStartedWatcher();
    expect(firstSource.closed).toBe(true);
    expect(secondSource.url).toBe("/watch");
    expect(harness.fakeState.watcher).toBe(secondSource as unknown as typeof harness.fakeState.watcher);
}

async function assertDiskChangeWithNoUnsavedEditsLoadsAndRenders() {
    // Scenario: the file changes on disk while the editor holds only saved text.
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "old";
    harness.setLastSavedDiagramText("old");
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.fakeCodeBox.value).toBe(harness.convertedDiskText);
    expect(harness.resetHistoryCalls).toEqual([harness.convertedDiskText]);
    expect(harness.renderCalls).toEqual(["render"]);
    expect(harness.confirmQuestions).toEqual([]);
}

async function assertDeletedDiskFileKeepsEditorText() {
    // Scenario: the watch event fires after the file is deleted (404).
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "old";
    harness.setLastSavedDiagramText("old");
    harness.diskResponse = { status: 404, text: "" };
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.fakeCodeBox.value).toBe("old");
    expect(harness.renderCalls).toEqual([]);
}

async function assertDiskTextEqualToLastSavedTextChangesNothing() {
    // Scenario: the editor's own save triggers the watch event.
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "typed more";
    harness.setLastSavedDiagramText(harness.diskText);
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.fakeCodeBox.value).toBe("typed more");
    expect(harness.confirmQuestions).toEqual([]);
    expect(harness.renderCalls).toEqual([]);
}

test("test_createDiagramWatcher_closes_the_previous_watcher_and_opens_one_for_the_watch_url", assertSecondWatcherReplacesFirst);
test("test_disk_change_with_no_unsaved_edits_loads_the_disk_text_and_renders", assertDiskChangeWithNoUnsavedEditsLoadsAndRenders);
test("test_deleted_disk_file_keeps_the_editor_text", assertDeletedDiskFileKeepsEditorText);
test("test_disk_text_equal_to_the_last_saved_text_changes_nothing", assertDiskTextEqualToLastSavedTextChangesNothing);
