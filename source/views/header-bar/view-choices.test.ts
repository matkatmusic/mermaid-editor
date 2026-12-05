import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const fakeState = { phoneViewShown: true, drawerFontSizePx: 0, inspectorFontSizePx: 0 };
mock.module("../../app/state.ts", () => ({ state: fakeState }));

const fakePhoneWorkspace = { hidden: false };
const fakePhoneViewButton = { pressed: "", setAttribute(name: string, value: string) {
    this.pressed = value;
} };
const fakeDrawerSelect = { value: "" };
const fakeInspectorSelect = { value: "" };
const rootStyleProperties: Record<string, string> = {};
const fakeElementsById: Record<string, unknown> = {
    phoneWorkspace: fakePhoneWorkspace,
    phoneViewBtn: fakePhoneViewButton,
    drawerFontSizeSelect: fakeDrawerSelect,
    inspectorFontSizeSelect: fakeInspectorSelect,
};
(globalThis as any).document = {
    getElementById: (id: string) => fakeElementsById[id],
    documentElement: { style: { setProperty: (name: string, value: string) => {
        rootStyleProperties[name] = value;
    } } },
};

const viewChoices = await import("./view-choices.ts");
const editorTypes = await import("../../model/editor-types.ts");

test("test_setViewChoicesFromMetadata_uses_saved_choices", () => {
    // Scenario: saved metadata sets the state and the page.
    viewChoices.setViewChoicesFromMetadata({ phoneViewShown: false, drawerFontSizePx: 20, inspectorFontSizePx: 22 } as any);
    assert.equal(fakeState.phoneViewShown, false);
    assert.equal(fakePhoneWorkspace.hidden, true);
    assert.equal(fakePhoneViewButton.pressed, "false");
    assert.equal(rootStyleProperties["--drawer-font-size"], "20px");
    assert.equal(rootStyleProperties["--inspector-font-size"], "22px");
    assert.equal(fakeDrawerSelect.value, "20");
    assert.equal(fakeInspectorSelect.value, "22");
});

test("test_setViewChoicesFromMetadata_uses_defaults_without_metadata", () => {
    // Scenario: no metadata shows the phone view and the default font sizes.
    viewChoices.setViewChoicesFromMetadata(null);
    assert.equal(fakeState.phoneViewShown, true);
    assert.equal(fakePhoneWorkspace.hidden, false);
    assert.equal(fakeState.drawerFontSizePx, editorTypes.DEFAULT_DRAWER_FONT_SIZE_PX);
    assert.equal(fakeState.inspectorFontSizePx, editorTypes.DEFAULT_INSPECTOR_FONT_SIZE_PX);
});
