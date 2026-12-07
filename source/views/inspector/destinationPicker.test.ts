import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { dispatchMouseClickOnSelector, getPickerState, selectChoiceWithDestinationPicker, insertTextIntoDestinationInput } from "../../../tests/views/inspector/destination-picker-helpers.ts";

async function assertClickOpensTheListWithEveryOption() {
    // Steps: select a choice, click the destination input, then read the list.
    await selectChoiceWithDestinationPicker();
    await dispatchMouseClickOnSelector("#destinationInput");
    const state = await getPickerState();
    assert.equal(state.listIsOpen, true);
    assert.deepEqual(state.listTexts, state.selectOptionTexts);
}

async function assertTypingKeepsOnlyMatchingOptions() {
    // Steps: select a choice, type "cherry", then read the list.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("cherry");
    const state = await getPickerState();
    assert.deepEqual(state.listTexts, ["Cherry (B_CHERRY_PIE)"]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_click_opens_the_list_with_every_option", assertClickOpensTheListWithEveryOption);
    test("test_destination_picker_typing_keeps_only_matching_options", assertTypingKeepsOnlyMatchingOptions);
}

if (import.meta.main) {
    main();
}
