import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnSelector, getPickerState, selectChoiceWithDestinationPicker, insertTextIntoDestinationInput } from "./destination-picker-helpers.ts";

async function assertSelectingChoiceShowsClosedPickerWithOptions() {
    // Step: select the choice node with the mouse.
    await selectChoiceWithDestinationPicker();
    // Step: the picker list is closed and the select holds options.
    const state = await getPickerState();
    assert.equal(state.listIsOpen, false);
    assert.ok(state.selectOptionTexts.length > 0);
}

async function assertClickingInputOpensTheList() {
    // Step: select the choice node, then click the destination input with the mouse.
    await selectChoiceWithDestinationPicker();
    await dispatchMouseClickOnSelector("#destinationInput");
    // Step: the list is open.
    assert.equal((await getPickerState()).listIsOpen, true);
}

async function assertTypingTextSetsTheInputValue() {
    // Step: select the choice node, then type into the destination input.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("cherry");
    // Step: the input holds the typed text.
    assert.equal((await getPickerState()).inputValue, "cherry");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_helpers_select_choice_shows_closed_picker_with_options", assertSelectingChoiceShowsClosedPickerWithOptions);
    test("test_destination_picker_helpers_click_on_input_opens_the_list", assertClickingInputOpensTheList);
    test("test_destination_picker_helpers_typing_sets_the_input_value", assertTypingTextSetsTheInputValue);
}

if (import.meta.main) {
    main();
}
