import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { dispatchNodeClick, resetEditorFixture } from "../../editorHelpers.ts";
import { getFirstViewChoices, getIsPhoneVisibleExpression, openFileWithViewChoices, readFileText, readShownViewChoices, resetPageToDefaults, waitForTextInFile } from "./headerTweaksHelpers.ts";

async function assertAFileWithoutTheViewKeysShowsThePhoneViewAndTheFirstFontSizes() {
    await resetPageToDefaults();
    await openFileWithViewChoices("view-choices-other.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await resetEditorFixture();
    assert.equal(await readShownViewChoices(), getFirstViewChoices());
}

async function assertTwoFilesWithDifferentViewKeysEachShowTheirOwnValues() {
    await resetPageToDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    assert.equal(await readShownViewChoices(), "false 15px 16px 15 16");
    await openFileWithViewChoices("view-choices-b.mmd", { phoneViewShown: true, drawerFontSizePx: 13, inspectorFontSizePx: 14 });
    assert.equal(await readShownViewChoices(), "true 13px 14px 13 14");
    await executeExpression("loadDiagram('view-choices-a.mmd')");
    assert.equal(await readShownViewChoices(), "false 15px 16px 15 16");
}

async function assertHandWrittenViewKeysStayInTheFileAfterASave() {
    await resetPageToDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await dispatchNodeClick("Q_Q1");
    await waitForTextInFile("view-choices-a.mmd", '"lastSelectedNodeId":"Q_Q1"');
    assert.ok((await readFileText("view-choices-a.mmd")).includes('"phoneViewShown":false,"drawerFontSizePx":15,"inspectorFontSizePx":16'));
}

async function assertANewDiagramShowsThePhoneViewAndTheFirstFontSizes() {
    await resetPageToDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await executeExpression("document.getElementById('newBtn').click()");
    await waitForExpression(`${getIsPhoneVisibleExpression()} && document.getElementById('drawerFontSizeSelect').value === '12' && document.getElementById('inspectorFontSizeSelect').value === '11'`);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_file_without_the_view_keys_shows_the_phone_view_and_the_first_font_sizes", assertAFileWithoutTheViewKeysShowsThePhoneViewAndTheFirstFontSizes);
    test("test_two_files_with_different_view_keys_each_show_their_own_values", assertTwoFilesWithDifferentViewKeysEachShowTheirOwnValues);
    test("test_hand_written_view_keys_stay_in_the_file_after_a_save", assertHandWrittenViewKeysStayInTheFileAfterASave);
    test("test_a_new_diagram_shows_the_phone_view_and_the_first_font_sizes", assertANewDiagramShowsThePhoneViewAndTheFirstFontSizes);
}

if (import.meta.main) {
    main();
}
