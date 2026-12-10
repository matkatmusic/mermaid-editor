import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import type { EditorMetadata } from "../../model/editorTypes.ts";

class FakeViewChoicesPage {
    private static instance: FakeViewChoicesPage | undefined;

    public readonly state = { phoneViewShown: true, drawerFontSizePx: 0, inspectorFontSizePx: 0, isDefaultClassDefPromptDisabled: false };
    public readonly phoneWorkspace = { hidden: false };
    public readonly phoneViewButton = { pressed: "", setAttribute(_name: string, value: string) {
        this.pressed = value;
    } };
    public readonly drawerSelect = { value: "" };
    public readonly inspectorSelect = { value: "" };
    public readonly rootStyleProperties: Record<string, string> = {};

    private constructor() {}

    public static getInstance(): FakeViewChoicesPage {
        if (FakeViewChoicesPage.instance === undefined)
            FakeViewChoicesPage.instance = new FakeViewChoicesPage();
        return FakeViewChoicesPage.instance;
    }
}

function getFakeState() {
    return FakeViewChoicesPage.getInstance().state;
}

function createFakeStateModule() {
    return { getState: getFakeState };
}

function createFakeElementsById(): Record<string, unknown> {
    const fakePage = FakeViewChoicesPage.getInstance();
    return {
        phoneWorkspace: fakePage.phoneWorkspace,
        phoneViewBtn: fakePage.phoneViewButton,
        drawerFontSizeSelect: fakePage.drawerSelect,
        inspectorFontSizeSelect: fakePage.inspectorSelect,
    };
}

function installFakeDocument(): void {
    const fakePage = FakeViewChoicesPage.getInstance();
    const fakeElementsById = createFakeElementsById();
    function getFakeElementById(id: string) {
        return fakeElementsById[id];
    }
    function setFakeRootStyleProperty(name: string, value: string) {
        fakePage.rootStyleProperties[name] = value;
    }
    const fakeDocument = {
        getElementById: getFakeElementById,
        documentElement: { style: { setProperty: setFakeRootStyleProperty } },
    };
    Reflect.set(globalThis, "document", fakeDocument);
}

async function loadViewChoicesWithFakes() {
    mock.module("../../app/state.ts", createFakeStateModule);
    installFakeDocument();
    const viewChoices = await import("./viewChoices.ts");
    const editorTypes = await import("../../model/editorTypes.ts");
    return { viewChoices, editorTypes, fakePage: FakeViewChoicesPage.getInstance() };
}

async function assertSavedChoicesSetStateAndPage() {
    // Scenario: saved metadata sets the state and the page.
    const { viewChoices, fakePage } = await loadViewChoicesWithFakes();
    viewChoices.setViewChoicesFromMetadata({ phoneViewShown: false, drawerFontSizePx: 20, inspectorFontSizePx: 22 } as EditorMetadata);
    assert.equal(fakePage.state.phoneViewShown, false);
    assert.equal(fakePage.phoneWorkspace.hidden, true);
    assert.equal(fakePage.phoneViewButton.pressed, "false");
    assert.equal(fakePage.rootStyleProperties["--drawer-font-size"], "20px");
    assert.equal(fakePage.rootStyleProperties["--inspector-font-size"], "22px");
    assert.equal(fakePage.drawerSelect.value, "20");
    assert.equal(fakePage.inspectorSelect.value, "22");
}

async function assertDefaultChoicesWithoutMetadata() {
    // Scenario: no metadata shows the phone view and the default font sizes.
    const { viewChoices, editorTypes, fakePage } = await loadViewChoicesWithFakes();
    viewChoices.setViewChoicesFromMetadata(null);
    assert.equal(fakePage.state.phoneViewShown, true);
    assert.equal(fakePage.phoneWorkspace.hidden, false);
    assert.equal(fakePage.state.drawerFontSizePx, editorTypes.DEFAULT_DRAWER_FONT_SIZE_PX);
    assert.equal(fakePage.state.inspectorFontSizePx, editorTypes.DEFAULT_INSPECTOR_FONT_SIZE_PX);
}

async function assertSavedPromptChoiceSetsState() {
    // Scenario: saved metadata with "do not ask again" sets the state field.
    const { viewChoices, fakePage } = await loadViewChoicesWithFakes();
    viewChoices.setViewChoicesFromMetadata({ isDefaultClassDefPromptDisabled: true } as EditorMetadata);
    assert.equal(fakePage.state.isDefaultClassDefPromptDisabled, true);
}

async function assertPromptChoiceIsOffWithoutMetadata() {
    // Scenario: a file with no saved prompt choice asks again.
    const { viewChoices, fakePage } = await loadViewChoicesWithFakes();
    fakePage.state.isDefaultClassDefPromptDisabled = true;
    viewChoices.setViewChoicesFromMetadata(null);
    assert.equal(fakePage.state.isDefaultClassDefPromptDisabled, false);
}

test("test_setViewChoicesFromMetadata_uses_saved_choices", assertSavedChoicesSetStateAndPage);
test("test_setViewChoicesFromMetadata_uses_the_saved_prompt_choice", assertSavedPromptChoiceSetsState);
test("test_setViewChoicesFromMetadata_resets_the_prompt_choice_without_metadata", assertPromptChoiceIsOffWithoutMetadata);
test("test_setViewChoicesFromMetadata_uses_defaults_without_metadata", assertDefaultChoicesWithoutMetadata);
