import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { KeyName, dispatchKeyPress } from "../../real-input.ts";
import { dispatchMouseClickOnSelector, getPickerState, selectChoiceWithDestinationPicker, insertTextIntoDestinationInput } from "./destination-picker-helpers.ts";

async function assertEscapeClosesListAndRestoresShownDestination() {
    // Step: type "banana", then press Escape.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("banana");
    await dispatchKeyPress(KeyName.Escape);
    // Step: the list is closed, the input shows B_END again, and the source did not change.
    const state = await getPickerState();
    assert.equal(state.listIsOpen, false);
    assert.equal(state.inputValue, "End (B_END)");
    assert.ok((await executeExpression("codeBox.value") as string).includes("Q_CHOICE_ASK_YES --> B_END"));
}

async function assertClickOutsideClosesListAndRestoresShownDestination() {
    // Step: type "banana", then click the Node text box.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("banana");
    await dispatchMouseClickOnSelector("#nodeTextInput");
    // Step: the list is closed and the input shows B_END again.
    const state = await getPickerState();
    assert.equal(state.listIsOpen, false);
    assert.equal(state.inputValue, "End (B_END)");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_escape_closes_the_list_and_restores_the_shown_destination", assertEscapeClosesListAndRestoresShownDestination);
    test("test_destination_picker_click_outside_closes_the_list_and_restores_the_shown_destination", assertClickOutsideClosesListAndRestoresShownDestination);
}

if (import.meta.main) {
    main();
}
