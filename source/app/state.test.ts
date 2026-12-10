import { test, mock } from "bun:test";
import assert from "node:assert/strict";

class FakeSourceEditor {
    public value = "start text";
}

interface ZoomGlobal {
    mainZoomPercent: number;
}

function createFakeElement(id: string): object {
    return { markerId: id };
}

async function loadStateModule(): Promise<typeof import("./state.ts")> {
    mock.module("./pageShellOnLoad.ts", getEmptyModule);
    mock.module("../views/editor-drawer/sourceEditor.ts", getFakeSourceEditorModule);
    const previousDocument = globalThis.document;
    globalThis.document = { body: {}, getElementById: createFakeElement } as unknown as Document;
    const stateModule = await import("./state.ts");
    globalThis.document = previousDocument;
    return stateModule;
}

function getEmptyModule(): object {
    return {};
}

function getFakeSourceEditorModule(): object {
    return { SourceEditor: FakeSourceEditor };
}

async function executeStartsWithDefaultsTest(): Promise<void> {
    // Scenario: a fresh state has default zoom and the phone view. Step: load the module.
    const { getState } = await loadStateModule();
    const state = getState();
    // Step: check the default values.
    assert.equal(state.mainZoomPercent, 100);
    assert.equal(state.phoneViewShown, true);
}

async function executeGlobalNameReadTest(): Promise<void> {
    // Scenario: old test code reads a state field as a bare global name. Step: load the module.
    const { getState } = await loadStateModule();
    const state = getState();
    // Step: change a field on the state object.
    state.mainZoomPercent = 150;
    // Step: check the global name shows the new value.
    assert.equal((globalThis as unknown as ZoomGlobal).mainZoomPercent, 150);
    state.mainZoomPercent = 100;
}

async function executeGlobalNameWriteTest(): Promise<void> {
    // Scenario: old test code sets a state field through a bare global name. Step: load the module.
    const { getState } = await loadStateModule();
    const state = getState();
    // Step: set the global name.
    (globalThis as unknown as ZoomGlobal).mainZoomPercent = 200;
    // Step: check the state object shows the new value.
    assert.equal(state.mainZoomPercent, 200);
    state.mainZoomPercent = 100;
}

test("test_state_starts_with_zoom_percent_100_and_phone_view_shown", executeStartsWithDefaultsTest);
test("test_state_field_is_readable_as_a_global_name", executeGlobalNameReadTest);
test("test_state_field_changes_when_the_global_name_is_set", executeGlobalNameWriteTest);
