import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "./editor-helpers.ts";
import { fillClassEditor, openClassPickerNew } from "./classHelpers.ts";

async function assertOpenClassPickerNewShowsTheClassEditorNameField() {
    // Open the class picker, click the new class entry, and read whether the class editor name field is visible.
    await resetEditorFixture();
    await openClassPickerNew();
    const isNameFieldVisible = await executeExpression<boolean>("document.getElementById('classEditorName').getClientRects().length > 0");
    assert.equal(isNameFieldVisible, true);
}

async function assertFillClassEditorSetsTheNameFillAndStrokeFields() {
    // Open the class picker new entry, fill the editor, and read the three field values back.
    await resetEditorFixture();
    await openClassPickerNew();
    await fillClassEditor("reflection", "#123456", "#654321");
    const fieldValuesJson = await executeExpression<string>(`JSON.stringify({
        name: document.getElementById('classEditorName').value,
        fill: document.getElementById('classEditorFill').value,
        stroke: document.getElementById('classEditorStroke').value,
    })`);
    const fieldValues = JSON.parse(fieldValuesJson) as { name: string; fill: string; stroke: string };
    assert.deepEqual(fieldValues, { name: "reflection", fill: "#123456", stroke: "#654321" });
}

function registerClassHelpersTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_open_class_picker_new_shows_the_class_editor_name_field", assertOpenClassPickerNewShowsTheClassEditorNameField);
    test("test_fill_class_editor_sets_the_name_fill_and_stroke_fields", assertFillClassEditorSetsTheNameFillAndStrokeFields);
}

describe("class helpers", registerClassHelpersTests);
