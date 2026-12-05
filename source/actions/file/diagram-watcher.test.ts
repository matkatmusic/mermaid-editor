import { beforeEach, expect, mock, test } from "bun:test";

const fakeCodeBox = { value: "" };
const fakeState = { watcher: null as { close: () => void } | null };
const renderCalls: string[] = [];
const resetHistoryCalls: string[] = [];
mock.module("../../app/dom.ts", () => ({ codeBox: fakeCodeBox }));
mock.module("../../app/state.ts", () => ({ state: fakeState }));
mock.module("../../views/main-diagram/render.ts", () => ({ render: () => renderCalls.push("render") }));
mock.module("../edit/editor-history.ts", () => ({ resetEditorHistory: (text: string) => resetHistoryCalls.push(text) }));

class FakeEventSource {
    public onmessage: (() => Promise<void>) | null = null;
    public onopen: (() => Promise<void>) | null = null;
    public closed = false;
    public constructor(public url: string) {}
    public close() {
        this.closed = true;
    }
}

const { createDiagramWatcher } = await import("./diagram-watcher.ts");
const { setLastSavedDiagramText } = await import("./diagram-save-state.ts");
const { buildSourceInCurrentFileFormat } = await import("../../model/editor-metadata.ts");

const DISK_TEXT = "flowchart TD\n    a --> b\n";
const CONVERTED_DISK_TEXT = buildSourceInCurrentFileFormat(DISK_TEXT);
const confirmQuestions: string[] = [];
let confirmAnswer = true;
let diskResponse = { status: 200, text: DISK_TEXT };

function startWatcher(): FakeEventSource {
    createDiagramWatcher("sample", "/watch", "/disk");
    return fakeState.watcher as unknown as FakeEventSource;
}

beforeEach(() => {
    renderCalls.length = 0;
    resetHistoryCalls.length = 0;
    confirmQuestions.length = 0;
    confirmAnswer = true;
    diskResponse = { status: 200, text: DISK_TEXT };
    fakeState.watcher = null;
    fakeCodeBox.value = "";
    setLastSavedDiagramText("");
    globalThis.EventSource = FakeEventSource as unknown as typeof EventSource;
    globalThis.fetch = (async () => ({ status: diskResponse.status, text: async () => diskResponse.text })) as unknown as typeof fetch;
    globalThis.window = { confirm: (question: string) => {
        confirmQuestions.push(question); return confirmAnswer;
    } } as unknown as typeof window;
});

test("test_createDiagramWatcher_closes_the_previous_watcher_and_opens_one_for_the_watch_url", () => {
    // Scenario: a second watcher replaces the first.
    const firstSource = startWatcher();
    const secondSource = startWatcher();
    expect(firstSource.closed).toBe(true);
    expect(secondSource.url).toBe("/watch");
    expect(fakeState.watcher).toBe(secondSource as unknown as typeof fakeState.watcher);
});

test("test_disk_change_with_no_unsaved_edits_loads_the_disk_text_and_renders", async () => {
    // Scenario: the file changes on disk while the editor holds only saved text.
    fakeCodeBox.value = "old";
    setLastSavedDiagramText("old");
    const source = startWatcher();
    await source.onmessage!();
    expect(fakeCodeBox.value).toBe(CONVERTED_DISK_TEXT);
    expect(resetHistoryCalls).toEqual([CONVERTED_DISK_TEXT]);
    expect(renderCalls).toEqual(["render"]);
    expect(confirmQuestions).toEqual([]);
});

test("test_deleted_disk_file_keeps_the_editor_text", async () => {
    // Scenario: the watch event fires after the file is deleted (404).
    fakeCodeBox.value = "old";
    setLastSavedDiagramText("old");
    diskResponse = { status: 404, text: "" };
    const source = startWatcher();
    await source.onmessage!();
    expect(fakeCodeBox.value).toBe("old");
    expect(renderCalls).toEqual([]);
});

test("test_disk_text_equal_to_the_last_saved_text_changes_nothing", async () => {
    // Scenario: the editor's own save triggers the watch event.
    fakeCodeBox.value = "typed more";
    setLastSavedDiagramText(DISK_TEXT);
    const source = startWatcher();
    await source.onmessage!();
    expect(fakeCodeBox.value).toBe("typed more");
    expect(confirmQuestions).toEqual([]);
    expect(renderCalls).toEqual([]);
});

test("test_stale_watcher_event_changes_nothing", async () => {
    // Scenario: an older watcher fires after a newer watcher replaced it.
    fakeCodeBox.value = "old";
    setLastSavedDiagramText("old");
    const staleSource = startWatcher();
    startWatcher();
    await staleSource.onmessage!();
    expect(fakeCodeBox.value).toBe("old");
    expect(renderCalls).toEqual([]);
});

test("test_disk_change_with_unsaved_edits_asks_once_and_keeps_edits_when_declined", async () => {
    // Scenario: the user declines the disk version; a second event for the same text does not ask again.
    fakeCodeBox.value = "unsaved edits";
    setLastSavedDiagramText("old");
    confirmAnswer = false;
    const source = startWatcher();
    await source.onmessage!();
    await source.onopen!();
    expect(confirmQuestions.length).toBe(1);
    expect(fakeCodeBox.value).toBe("unsaved edits");
    expect(renderCalls).toEqual([]);
});

test("test_disk_change_with_unsaved_edits_loads_the_disk_text_when_approved", async () => {
    // Scenario: the user approves the disk version.
    fakeCodeBox.value = "unsaved edits";
    setLastSavedDiagramText("old");
    const source = startWatcher();
    await source.onmessage!();
    expect(confirmQuestions.length).toBe(1);
    expect(fakeCodeBox.value).toBe(CONVERTED_DISK_TEXT);
    expect(renderCalls).toEqual(["render"]);
});
