import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick } from "../../editorHelpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { getReadInspectorSizesExpression, setFontSizeSelectValue, readList, resetPageToDefaults, waitForTextInFile } from "./headerTweaksHelpers.ts";

function getInspectorTextCutOffExpression() {
    return `JSON.stringify((() => {
        const inspector = document.getElementById('nodeInspector');
        const box = inspector.getBoundingClientRect();
        const parts = [...inspector.querySelectorAll('label, span, input, textarea, select, button')].filter((each) => each.checkVisibility() && each.getBoundingClientRect().width > 1);
        const outside = parts.filter((each) => { const rect = each.getBoundingClientRect(); return rect.right > box.right + 1 || rect.bottom > Math.min(box.bottom, innerHeight) + 1; });
        const tooLow = parts.filter((each) => (each.tagName === 'TEXTAREA' || each.type === 'text' || each.tagName === 'SELECT') && each.scrollHeight > each.clientHeight + 1);
        return [...outside, ...tooLow].map((each) => each.id || each.tagName + ' ' + each.textContent.trim().slice(0, 30));
    })())`;
}

async function assertPickerChangesLabelsAndFields() {
    await resetPageToDefaults();
    await dispatchNodeClick("Q_Q1");
    await setFontSizeSelectValue("inspectorFontSizeSelect", 16);
    assert.deepEqual(await readList(getReadInspectorSizesExpression()), ["16px"]);
}

async function assertFontSizeIsSavedAndStaysAtNextOpen() {
    await resetPageToDefaults();
    await setFontSizeSelectValue("inspectorFontSizeSelect", 16);
    await waitForTextInFile(getEditorFixtureName(), '"inspectorFontSizePx":16');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${getEditorFixtureName()}')`);
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(getReadInspectorSizesExpression()), ["16px"]);
    assert.equal(await executeExpression("document.getElementById('inspectorFontSizeSelect').value"), "16");
}

async function assertInspectorCutsNoTextAt18Pixels() {
    await resetPageToDefaults();
    await setFontSizeSelectValue("inspectorFontSizeSelect", 18);
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(getReadInspectorSizesExpression()), ["18px"]);
    const cut = await readList(getInspectorTextCutOffExpression());
    assert.deepEqual(cut, []);
}

function registerInspectorFontSizeTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_inspector_font_size_picker_changes_the_labels_and_fields", assertPickerChangesLabelsAndFields);
    test("test_the_inspector_font_size_is_saved_in_the_file_and_stays_at_the_next_open", assertFontSizeIsSavedAndStaysAtNextOpen);
    test("test_the_inspector_cuts_no_text_at_18_pixels", assertInspectorCutsNoTextAt18Pixels);
}

describe("header-inspector-font-size", registerInspectorFontSizeTests);
