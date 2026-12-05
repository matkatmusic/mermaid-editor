import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnSelector, getPickerState, selectChoiceWithDestinationPicker } from "./destination-picker-helpers.ts";

async function assertPickerShowsPresentDestinationWhenNotInUse(): Promise<void> {
    // Step: select a choice whose destination is B_END.
    await selectChoiceWithDestinationPicker();
    // Step: the input shows the text and the id of B_END, and the list is closed.
    const state = await getPickerState();
    assert.equal(state.inputValue, "End (B_END)");
    assert.equal(state.listIsOpen, false);
}

async function assertPickerListOffersSameNodesAsOldSelect(): Promise<void> {
    // Step: click the input with nothing typed.
    await selectChoiceWithDestinationPicker();
    await dispatchMouseClickOnSelector("#destinationInput");
    // Step: the list shows every option of the select, in the same order.
    const state = await getPickerState();
    assert.equal(state.listIsOpen, true);
    assert.deepEqual(state.listTexts, state.selectOptionTexts);
}

async function assertPickerInputHasLabel(): Promise<void> {
    // Step: select a choice.
    await selectChoiceWithDestinationPicker();
    // Step: the input is labelled by the "Destination:" text.
    assert.equal(await executeExpression("document.getElementById('destinationInput').labels[0].textContent.includes('Destination:')"), true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_shows_the_present_destination_when_not_in_use", assertPickerShowsPresentDestinationWhenNotInUse);
    test("test_destination_picker_list_offers_the_same_nodes_as_the_old_select", assertPickerListOffersSameNodesAsOldSelect);
    test("test_destination_picker_input_has_a_label", assertPickerInputHasLabel);
}

if (import.meta.main) {
    main();
}
