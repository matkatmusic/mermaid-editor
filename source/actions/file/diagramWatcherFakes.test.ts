// No test, because the function starts tmux, claude, a network call or a live model: - loadFreshHarness - DiagramWatcherTestHarness.loadModulesOnce No test, because the function calls code the script could not trace: - DiagramWatcherTestHarness.resetFakes - DiagramWatcherTestHarness.createStartedWatcher
import { expect, test } from "bun:test";
import { createFakeDomModule, createFakeEditorHistoryModule, createFakeRenderModule, createFakeStateModule, DiagramWatcherTestHarness } from "./diagramWatcherFakes.ts";

function assertGetInstanceReturnsSameHarnessEveryCall() {
    // Scenario: two calls return one shared harness.
    const firstHarness = DiagramWatcherTestHarness.getInstance();
    const secondHarness = DiagramWatcherTestHarness.getInstance();
    expect(secondHarness).toBe(firstHarness);
}

function assertGetInstanceStartsWithSavedDiskResponse() {
    // Scenario: the harness starts with a 200 disk response that holds the disk text.
    const harness = DiagramWatcherTestHarness.getInstance();
    expect(harness.diskResponse.status).toBe(200);
    expect(harness.diskResponse.text).toBe(harness.diskText);
}

function assertFakeDomModuleExposesHarnessCodeBox() {
    // Scenario: the fake dom module holds the code box of the shared harness.
    const harness = DiagramWatcherTestHarness.getInstance();
    expect(createFakeDomModule().codeBox).toBe(harness.fakeCodeBox);
}

function assertFakeStateModuleExposesHarnessState() {
    // Scenario: the fake state module holds the state object of the shared harness.
    const harness = DiagramWatcherTestHarness.getInstance();
    expect(createFakeStateModule().state).toBe(harness.fakeState);
}

function assertFakeRenderModuleRecordsEachRender() {
    // Scenario: each call of the fake render adds one entry to the render list.
    const harness = DiagramWatcherTestHarness.getInstance();
    harness.renderCalls.length = 0;
    const fakeRenderModule = createFakeRenderModule();
    fakeRenderModule.render();
    fakeRenderModule.render();
    expect(harness.renderCalls).toEqual(["render", "render"]);
    harness.renderCalls.length = 0;
}

function assertFakeRenderModuleRecordsNothingBeforeFirstCall() {
    // Scenario: making the fake render module does not call render.
    const harness = DiagramWatcherTestHarness.getInstance();
    harness.renderCalls.length = 0;
    createFakeRenderModule();
    expect(harness.renderCalls).toEqual([]);
}

function assertFakeEditorHistoryModuleRecordsResetText() {
    // Scenario: the fake history reset stores the text it receives, an empty text too.
    const harness = DiagramWatcherTestHarness.getInstance();
    harness.resetHistoryCalls.length = 0;
    const fakeEditorHistoryModule = createFakeEditorHistoryModule();
    fakeEditorHistoryModule.resetEditorHistory("first text");
    fakeEditorHistoryModule.resetEditorHistory("");
    expect(harness.resetHistoryCalls).toEqual(["first text", ""]);
    harness.resetHistoryCalls.length = 0;
}

test("getInstance returns the same harness every call", assertGetInstanceReturnsSameHarnessEveryCall);
test("getInstance starts with a saved disk response", assertGetInstanceStartsWithSavedDiskResponse);
test("createFakeDomModule exposes the harness code box", assertFakeDomModuleExposesHarnessCodeBox);
test("createFakeStateModule exposes the harness state", assertFakeStateModuleExposesHarnessState);
test("createFakeRenderModule records each render", assertFakeRenderModuleRecordsEachRender);
test("createFakeRenderModule records nothing before the first call", assertFakeRenderModuleRecordsNothingBeforeFirstCall);
test("createFakeEditorHistoryModule records reset text", assertFakeEditorHistoryModuleRecordsResetText);
