import { test, mock } from "bun:test";
import assert from "node:assert/strict";

function getBlockSource() {
    return 'flowchart TD\n  B_A["A"]';
}

function getBlockAfterSource() {
    return `${getBlockSource()}\n  B_NEW_1["New block"]\n  B_A --> B_NEW_1`;
}

function getFourClassDefs() {
    return '\nclassDef Decision fill:#123456,stroke:#000000\nclassDef Yes-path fill:#00ff00,stroke:#000000\nclassDef No-path fill:#ff0000,stroke:#000000\nclassDef information fill:#ffffff,stroke:#000000';
}

function installFakePageModules(codeBoxText: string, fakeState: { isDefaultClassDefPromptDisabled: boolean }) {
    function getFakeDomModule() {
        return { codeBox: { value: codeBoxText } };
    }
    function getFakeState() {
        return fakeState;
    }
    function getFakeStateModule() {
        return { getState: getFakeState };
    }
    mock.module("../../app/dom.ts", getFakeDomModule);
    mock.module("../../app/state.ts", getFakeStateModule);
}

function installFakeEditorActionsModule(fakeState: { isDefaultClassDefPromptDisabled: boolean }, appliedSources: string[], flagsWhenApplied: boolean[]) {
    function applyFakeEditorSource(source: string) {
        appliedSources.push(source);
        flagsWhenApplied.push(fakeState.isDefaultClassDefPromptDisabled);
    }
    function getFakeEditorActionsModule() {
        return { applyEditorSource: applyFakeEditorSource };
    }
    mock.module("./editorActions.ts", getFakeEditorActionsModule);
}

function installFakeDialogModule(answer: string, dialogCalls: string[][]) {
    function openFakeDialog(missingNames: string[]) {
        dialogCalls.push(missingNames);
        return Promise.resolve(answer);
    }
    function getFakeDialogModule() {
        return { MissingClassDefsAnswer: { Yes: "yes", No: "no", DoNotAskAgain: "never" }, openMissingClassDefsDialog: openFakeDialog };
    }
    mock.module("../../views/inspector/missingClassDefsDialog.ts", getFakeDialogModule);
}

async function loadAddedNodeSourceWithFakes(codeBoxText: string, answer: string, isPromptDisabled: boolean) {
    const fakeState = { isDefaultClassDefPromptDisabled: isPromptDisabled };
    const recorder = { appliedSources: [] as string[], flagsWhenApplied: [] as boolean[], dialogCalls: [] as string[][] };
    installFakePageModules(codeBoxText, fakeState);
    installFakeEditorActionsModule(fakeState, recorder.appliedSources, recorder.flagsWhenApplied);
    installFakeDialogModule(answer, recorder.dialogCalls);
    // A new query string gives a new module instance that reads these fakes.
    const addedNodeSource = await import(`./editorAddedNodeSource.ts?fake=${Math.random()}`);
    return { addedNodeSource, fakeState, ...recorder };
}

async function test_applyAddedNodeSource_assigns_the_class_without_asking_when_all_four_classDefs_exist() {
    const loaded = await loadAddedNodeSourceWithFakes(`${getBlockSource()}${getFourClassDefs()}`, "no", false);
    await loaded.addedNodeSource.applyAddedNodeSource(`${getBlockAfterSource()}${getFourClassDefs()}`);
    assert.equal(loaded.dialogCalls.length, 0);
    assert.ok(loaded.appliedSources[0].includes("class B_NEW_1 information"));
}

async function test_applyAddedNodeSource_adds_nothing_without_asking_when_the_document_turned_the_prompt_off() {
    const loaded = await loadAddedNodeSourceWithFakes(getBlockSource(), "yes", true);
    await loaded.addedNodeSource.applyAddedNodeSource(getBlockAfterSource());
    assert.equal(loaded.dialogCalls.length, 0);
    assert.deepEqual(loaded.appliedSources, [getBlockAfterSource()]);
}

async function test_applyAddedNodeSource_adds_the_classDefs_and_the_class_on_yes() {
    const loaded = await loadAddedNodeSourceWithFakes(getBlockSource(), "yes", false);
    await loaded.addedNodeSource.applyAddedNodeSource(getBlockAfterSource());
    assert.deepEqual(loaded.dialogCalls, [["Decision", "Yes-path", "No-path", "information"]]);
    assert.ok(loaded.appliedSources[0].includes("classDef information fill:#ffffff"));
    assert.ok(loaded.appliedSources[0].includes("class B_NEW_1 information"));
}

async function test_applyAddedNodeSource_adds_nothing_and_keeps_asking_on_no() {
    const loaded = await loadAddedNodeSourceWithFakes(getBlockSource(), "no", false);
    await loaded.addedNodeSource.applyAddedNodeSource(getBlockAfterSource());
    assert.deepEqual(loaded.appliedSources, [getBlockAfterSource()]);
    assert.equal(loaded.fakeState.isDefaultClassDefPromptDisabled, false);
}

async function test_applyAddedNodeSource_stores_the_choice_before_it_applies_on_do_not_ask_again() {
    const loaded = await loadAddedNodeSourceWithFakes(getBlockSource(), "never", false);
    await loaded.addedNodeSource.applyAddedNodeSource(getBlockAfterSource());
    assert.deepEqual(loaded.appliedSources, [getBlockAfterSource()]);
    assert.deepEqual(loaded.flagsWhenApplied, [true]);
}

test("test_applyAddedNodeSource_assigns_the_class_without_asking_when_all_four_classDefs_exist", test_applyAddedNodeSource_assigns_the_class_without_asking_when_all_four_classDefs_exist);
test("test_applyAddedNodeSource_adds_nothing_without_asking_when_the_document_turned_the_prompt_off", test_applyAddedNodeSource_adds_nothing_without_asking_when_the_document_turned_the_prompt_off);
test("test_applyAddedNodeSource_adds_the_classDefs_and_the_class_on_yes", test_applyAddedNodeSource_adds_the_classDefs_and_the_class_on_yes);
test("test_applyAddedNodeSource_adds_nothing_and_keeps_asking_on_no", test_applyAddedNodeSource_adds_nothing_and_keeps_asking_on_no);
test("test_applyAddedNodeSource_stores_the_choice_before_it_applies_on_do_not_ask_again", test_applyAddedNodeSource_stores_the_choice_before_it_applies_on_do_not_ask_again);
