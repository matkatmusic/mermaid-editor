class FakeEventSource {
    public onmessage: (() => Promise<void>) | null = null;
    public onopen: (() => Promise<void>) | null = null;
    public closed = false;
    public constructor(public url: string) {}
    public close() {
        this.closed = true;
    }
}

export class DiagramWatcherTestHarness {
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
    public createDiagramWatcher!: typeof import("./diagramWatcher.ts").createDiagramWatcher;
    public setLastSavedDiagramText!: typeof import("./diagramSaveState.ts").setLastSavedDiagramText;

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
        const watcherModule = await import("./diagramWatcher.ts");
        const saveStateModule = await import("./diagramSaveState.ts");
        const editorMetadataModule = await import("../../model/editorMetadata.ts");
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
        this.installGlobalFakes();
    }

    private installGlobalFakes(): void {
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

export function createFakeDomModule() {
    return { codeBox: DiagramWatcherTestHarness.getInstance().fakeCodeBox };
}

export function createFakeStateModule() {
    // return { state: DiagramWatcherTestHarness.getInstance().fakeState };
    return { getState: getFakeState };
}

function getFakeState() {
    return DiagramWatcherTestHarness.getInstance().fakeState;
}

export function createFakeRenderModule() {
    return { render: () => DiagramWatcherTestHarness.getInstance().renderCalls.push("render") };
}

export function createFakeEditorHistoryModule() {
    return { resetEditorHistory: (text: string) => DiagramWatcherTestHarness.getInstance().resetHistoryCalls.push(text) };
}

export async function loadFreshHarness(): Promise<DiagramWatcherTestHarness> {
    const harness = DiagramWatcherTestHarness.getInstance();
    await harness.loadModulesOnce();
    harness.resetFakes();
    return harness;
}
