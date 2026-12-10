import { expect, mock, test } from "bun:test";
import { createFakeDomModule, createFakeEditorHistoryModule, createFakeRenderModule, createFakeStateModule, loadFreshHarness } from "./diagramWatcherFakes.ts";

async function loadFreshHarnessWithFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("../../app/state.ts", createFakeStateModule);
    mock.module("../../views/main-diagram/render.ts", createFakeRenderModule);
    mock.module("../edit/editorHistory.ts", createFakeEditorHistoryModule);
    return loadFreshHarness();
}

async function assertStaleWatcherEventChangesNothing() {
    // Scenario: an older watcher fires after a newer watcher replaced it.
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "old";
    harness.setLastSavedDiagramText("old");
    const staleSource = harness.createStartedWatcher();
    harness.createStartedWatcher();
    await staleSource.onmessage!();
    expect(harness.fakeCodeBox.value).toBe("old");
    expect(harness.renderCalls).toEqual([]);
}

async function assertDeclinedDiskChangeAsksOnceAndKeepsEdits() {
    // Scenario: the user declines the disk version; a second event for the same text does not ask again.
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "unsaved edits";
    harness.setLastSavedDiagramText("old");
    harness.confirmAnswer = false;
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    await source.onopen!();
    expect(harness.confirmQuestions.length).toBe(1);
    expect(harness.fakeCodeBox.value).toBe("unsaved edits");
    expect(harness.renderCalls).toEqual([]);
}

async function assertApprovedDiskChangeLoadsDiskText() {
    // Scenario: the user approves the disk version.
    const harness = await loadFreshHarnessWithFakeModules();
    harness.fakeCodeBox.value = "unsaved edits";
    harness.setLastSavedDiagramText("old");
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.confirmQuestions.length).toBe(1);
    expect(harness.fakeCodeBox.value).toBe(harness.convertedDiskText);
    expect(harness.renderCalls).toEqual(["render"]);
}

test("test_stale_watcher_event_changes_nothing", assertStaleWatcherEventChangesNothing);
test("test_disk_change_with_unsaved_edits_asks_once_and_keeps_edits_when_declined", assertDeclinedDiskChangeAsksOnceAndKeepsEdits);
test("test_disk_change_with_unsaved_edits_loads_the_disk_text_when_approved", assertApprovedDiskChangeLoadsDiskText);
