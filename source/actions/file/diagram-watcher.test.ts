import { expect, mock, test } from "bun:test";

class FakeEventSource {
    public onmessage: (() => Promise<void>) | null = null;
    public onopen: (() => Promise<void>) | null = null;
    public closed = false;
    public constructor(public url: string) {}
    public close() {
        this.closed = true;
    }
}

class DiagramWatcherTestHarness {
    private static instance: DiagramWatcherTestHarness | null = null;
    private modulesLoaded = false;
    public readonly fakeCodeBox = { value: "" };
    public readonly fakeState = { watcher: null as { close: () => void } | null };
    public readonly renderCalls: string[] = [];
    public readonly resetHistoryCalls: string[] = [];
    public readonly confirmQuestions: string[] = [];
    public readonly diskText = "flowchart TD\n    a --> b\n";
    public convertedDiskText = "";
    public confirmAnswer = true;
    public diskResponse = { status: 200, text: this.diskText };
    public createDiagramWatcher!: typeof import("./diagram-watcher.ts").createDiagramWatcher;
    public setLastSavedDiagramText!: typeof import("./diagram-save-state.ts").setLastSavedDiagramText;

    private constructor() {}

    public static getInstance(): DiagramWatcherTestHarness {
        if (DiagramWatcherTestHarness.instance === null) {
            DiagramWatcherTestHarness.instance = new DiagramWatcherTestHarness();
        }
        return DiagramWatcherTestHarness.instance;
    }

    public async loadModulesOnce(): Promise<void> {
        if (this.modulesLoaded) {
            return;
        }
        mock.module("../../app/dom.ts", createFakeDomModule);
        mock.module("../../app/state.ts", createFakeStateModule);
        mock.module("../../views/main-diagram/render.ts", createFakeRenderModule);
        mock.module("../edit/editor-history.ts", createFakeEditorHistoryModule);
        const watcherModule = await import("./diagram-watcher.ts");
        const saveStateModule = await import("./diagram-save-state.ts");
        const editorMetadataModule = await import("../../model/editor-metadata.ts");
        this.createDiagramWatcher = watcherModule.createDiagramWatcher;
        this.setLastSavedDiagramText = saveStateModule.setLastSavedDiagramText;
        this.convertedDiskText = editorMetadataModule.buildSourceInCurrentFileFormat(this.diskText);
        this.modulesLoaded = true;
    }

    public resetFakes(): void {
        this.renderCalls.length = 0;
        this.resetHistoryCalls.length = 0;
        this.confirmQuestions.length = 0;
        this.confirmAnswer = true;
        this.diskResponse = { status: 200, text: this.diskText };
        this.fakeState.watcher = null;
        this.fakeCodeBox.value = "";
        this.setLastSavedDiagramText("");
        globalThis.EventSource = FakeEventSource as unknown as typeof EventSource;
        globalThis.fetch = (async () => ({ status: this.diskResponse.status, text: async () => this.diskResponse.text })) as unknown as typeof fetch;
        globalThis.window = { confirm: (question: string) => {
            this.confirmQuestions.push(question);
            return this.confirmAnswer;
        } } as unknown as typeof window;
    }

    public createStartedWatcher(): FakeEventSource {
        this.createDiagramWatcher("sample", "/watch", "/disk");
        return this.fakeState.watcher as unknown as FakeEventSource;
    }
}

function createFakeDomModule() {
    return { codeBox: DiagramWatcherTestHarness.getInstance().fakeCodeBox };
}

function createFakeStateModule() {
    return { state: DiagramWatcherTestHarness.getInstance().fakeState };
}

function createFakeRenderModule() {
    return { render: () => DiagramWatcherTestHarness.getInstance().renderCalls.push("render") };
}

function createFakeEditorHistoryModule() {
    return { resetEditorHistory: (text: string) => DiagramWatcherTestHarness.getInstance().resetHistoryCalls.push(text) };
}

async function loadFreshHarness(): Promise<DiagramWatcherTestHarness> {
    const harness = DiagramWatcherTestHarness.getInstance();
    await harness.loadModulesOnce();
    harness.resetFakes();
    return harness;
}

async function assertSecondWatcherReplacesFirst() {
    // Scenario: a second watcher replaces the first.
    const harness = await loadFreshHarness();
    const firstSource = harness.createStartedWatcher();
    const secondSource = harness.createStartedWatcher();
    expect(firstSource.closed).toBe(true);
    expect(secondSource.url).toBe("/watch");
    expect(harness.fakeState.watcher).toBe(secondSource as unknown as typeof harness.fakeState.watcher);
}

async function assertDiskChangeWithNoUnsavedEditsLoadsAndRenders() {
    // Scenario: the file changes on disk while the editor holds only saved text.
    const harness = await loadFreshHarness();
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
    const harness = await loadFreshHarness();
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
    const harness = await loadFreshHarness();
    harness.fakeCodeBox.value = "typed more";
    harness.setLastSavedDiagramText(harness.diskText);
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.fakeCodeBox.value).toBe("typed more");
    expect(harness.confirmQuestions).toEqual([]);
    expect(harness.renderCalls).toEqual([]);
}

async function assertStaleWatcherEventChangesNothing() {
    // Scenario: an older watcher fires after a newer watcher replaced it.
    const harness = await loadFreshHarness();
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
    const harness = await loadFreshHarness();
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
    const harness = await loadFreshHarness();
    harness.fakeCodeBox.value = "unsaved edits";
    harness.setLastSavedDiagramText("old");
    const source = harness.createStartedWatcher();
    await source.onmessage!();
    expect(harness.confirmQuestions.length).toBe(1);
    expect(harness.fakeCodeBox.value).toBe(harness.convertedDiskText);
    expect(harness.renderCalls).toEqual(["render"]);
}

test("test_createDiagramWatcher_closes_the_previous_watcher_and_opens_one_for_the_watch_url", assertSecondWatcherReplacesFirst);
test("test_disk_change_with_no_unsaved_edits_loads_the_disk_text_and_renders", assertDiskChangeWithNoUnsavedEditsLoadsAndRenders);
test("test_deleted_disk_file_keeps_the_editor_text", assertDeletedDiskFileKeepsEditorText);
test("test_disk_text_equal_to_the_last_saved_text_changes_nothing", assertDiskTextEqualToLastSavedTextChangesNothing);
test("test_stale_watcher_event_changes_nothing", assertStaleWatcherEventChangesNothing);
test("test_disk_change_with_unsaved_edits_asks_once_and_keeps_edits_when_declined", assertDeclinedDiskChangeAsksOnceAndKeepsEdits);
test("test_disk_change_with_unsaved_edits_loads_the_disk_text_when_approved", assertApprovedDiskChangeLoadsDiskText);
