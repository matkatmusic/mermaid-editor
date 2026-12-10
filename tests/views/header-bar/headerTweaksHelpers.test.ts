import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { getFirstViewChoices, setFontSizeSelectValue, openFileWithViewChoices, readFileText, readList, readShownViewChoices, resetPageToDefaults, waitForTextInFile } from "./headerTweaksHelpers.ts";

async function assertStartAtDefaultsShowsTheFirstViewChoices() {
    await resetPageToDefaults();
    assert.equal(await readShownViewChoices(), getFirstViewChoices());
}

async function assertSetFontSizeSelectValueSetsTheSelectValue() {
    await resetPageToDefaults();
    await setFontSizeSelectValue("drawerFontSizeSelect", 16);
    assert.equal(await executeExpression("document.getElementById('drawerFontSizeSelect').value"), "16");
}

async function assertReadListParsesAJsonListOfStrings() {
    assert.deepEqual(await readList("JSON.stringify(['a', 'b'])"), ["a", "b"]);
}

async function assertOpenFileWithViewChoicesSavesTheChoicesInTheFile() {
    await resetPageToDefaults();
    await openFileWithViewChoices("tweaks-helpers-a.mmd", { phoneViewShown: false });
    await waitForTextInFile("tweaks-helpers-a.mmd", '"phoneViewShown":false');
    assert.ok((await readFileText("tweaks-helpers-a.mmd")).includes('"phoneViewShown":false'));
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_startAtDefaults_shows_the_first_view_choices", assertStartAtDefaultsShowsTheFirstViewChoices);
    test("test_setFontSizeSelectValue_sets_the_select_value", assertSetFontSizeSelectValueSetsTheSelectValue);
    test("test_readList_parses_a_json_list_of_strings", assertReadListParsesAJsonListOfStrings);
    test("test_openFileWithViewChoices_saves_the_choices_in_the_file", assertOpenFileWithViewChoicesSavesTheChoicesInTheFile);
}

if (import.meta.main) {
    main();
}
