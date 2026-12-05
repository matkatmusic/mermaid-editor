import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { FIRST_VIEW_CHOICES, setFontSizeSelectValue, openFileWithViewChoices, readFileText, readList, readShownViewChoices, resetPageToDefaults, waitForTextInFile } from "./header-tweaks-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_startAtDefaults_shows_the_first_view_choices", async () => {
    await resetPageToDefaults();
    assert.equal(await readShownViewChoices(), FIRST_VIEW_CHOICES);
});

test("test_setFontSizeSelectValue_sets_the_select_value", async () => {
    await resetPageToDefaults();
    await setFontSizeSelectValue("drawerFontSizeSelect", 16);
    assert.equal(await executeExpression("document.getElementById('drawerFontSizeSelect').value"), "16");
});

test("test_readList_parses_a_json_list_of_strings", async () => {
    assert.deepEqual(await readList("JSON.stringify(['a', 'b'])"), ["a", "b"]);
});

test("test_openFileWithViewChoices_saves_the_choices_in_the_file", async () => {
    await resetPageToDefaults();
    await openFileWithViewChoices("tweaks-helpers-a.mmd", { phoneViewShown: false });
    await waitForTextInFile("tweaks-helpers-a.mmd", '"phoneViewShown":false');
    assert.ok((await readFileText("tweaks-helpers-a.mmd")).includes('"phoneViewShown":false'));
});
