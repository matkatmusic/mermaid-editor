import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { dispatchNodeClick } from "../../editorHelpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filteredRouteViewHelpers.ts";
import { getReadDrawerSizesExpression, getReadInspectorSizesExpression, getReadLineNumberOffsetExpression, setFontSizeSelectValue, readList, resetPageToDefaults, waitForTextInFile } from "./headerTweaksHelpers.ts";

async function assertNodeInspectorUsesHeaderButtonFontSize() {
    await resetPageToDefaults();
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(getReadInspectorSizesExpression()), ["11px"]);
}

async function assertFontSizeSelectOffersElevenToEighteenPixels(selectId: string, defaultSize: string) {
    await resetPageToDefaults();
    assert.equal(await executeExpression(`document.getElementById('${selectId}').closest('#viewOptionsMenuItems') !== null`), true);
    assert.deepEqual(await readList(`JSON.stringify([...document.getElementById('${selectId}').options].map((each) => each.value))`), ["11", "12", "13", "14", "15", "16", "17", "18"]);
    assert.equal(await executeExpression(`document.getElementById('${selectId}').value`), defaultSize);
}

async function assertOptionsMenuStaysOpenWhileFontSizeChanges(selectId: string) {
    await resetPageToDefaults();
    await dispatchClickWithMouse("#viewOptionsBtn");
    await setFontSizeSelectValue(selectId, 15);
    assert.equal(await executeExpression(`document.getElementById('${selectId}').value`), "15");
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenu').open"), true);
}

async function assertDrawerFontSizePickerChangesTextAndLineNumbers() {
    await resetPageToDefaults();
    await setFontSizeSelectValue("drawerFontSizeSelect", 16);
    assert.deepEqual(await readList(getReadDrawerSizesExpression()), ["16px"]);
}

async function assertDrawerFontSizeIsSavedInFile() {
    await resetPageToDefaults();
    await setFontSizeSelectValue("drawerFontSizeSelect", 16);
    await waitForTextInFile(getEditorFixtureName(),'"drawerFontSizePx":16');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${getEditorFixtureName()}')`);
    assert.deepEqual(await readList(getReadDrawerSizesExpression()), ["16px"]);
    assert.equal(await executeExpression("document.getElementById('drawerFontSizeSelect').value"), "16");
}

async function assertLineNumberStaysOnHeightOfItsLine(size: number) {
    await resetPageToDefaults();
    await setFontSizeSelectValue("drawerFontSizeSelect", size);
    assert.deepEqual(await readList(getReadDrawerSizesExpression()), [`${size}px`]);
    await waitForExpression(`${getReadLineNumberOffsetExpression()} <= 1`);
}

async function assertNodeInspectorUsesFontFamilyOfHeaderButtons() {
    await resetPageToDefaults();
    await dispatchNodeClick("Q_Q1");
    // Read the font family of a header button.
    const headerFontFamily = await executeExpression<string>("getComputedStyle(document.getElementById('viewOptionsBtn')).fontFamily");
    // Each shown label and field of the inspector has that one font family.
    assert.deepEqual(await readList("JSON.stringify([...new Set([...document.querySelectorAll('#nodeInspector label, #nodeInspector span, #nodeInspector input, #nodeInspector textarea, #nodeInspector select, #nodeInspector #classPickerBtn')].filter((each) => each.checkVisibility()).map((each) => getComputedStyle(each).fontFamily))])"), [headerFontFamily]);
}

function registerHeaderFontSizeTests() {
    registerBrowserHooks(import.meta.url);

    test("test_the_node_inspector_labels_and_fields_use_the_header_button_font_size", assertNodeInspectorUsesHeaderButtonFontSize);

    for (const [selectId, defaultSize] of [["drawerFontSizeSelect", "12"], ["inspectorFontSizeSelect", "11"]]) {
        test(`test_the_${selectId}_offers_11_to_18_pixels_and_starts_at_${defaultSize}`, assertFontSizeSelectOffersElevenToEighteenPixels.bind(null, selectId, defaultSize));
        test(`test_the_options_menu_stays_open_while_the_user_changes_the_${selectId}`, assertOptionsMenuStaysOpenWhileFontSizeChanges.bind(null, selectId));
    }

    test("test_the_drawer_font_size_picker_changes_the_text_and_the_line_numbers", assertDrawerFontSizePickerChangesTextAndLineNumbers);
    test("test_the_drawer_font_size_is_saved_in_the_file_and_stays_at_the_next_open", assertDrawerFontSizeIsSavedInFile);

    for (const size of [11, 18]) {
        test(`test_each_line_number_stays_on_the_height_of_its_line_at_${size}_pixels`, assertLineNumberStaysOnHeightOfItsLine.bind(null, size));
    }

    test("test_the_node_inspector_labels_and_fields_use_the_font_family_of_the_header_buttons", assertNodeInspectorUsesFontFamilyOfHeaderButtons);
}

describe("header font sizes", registerHeaderFontSizeTests);
