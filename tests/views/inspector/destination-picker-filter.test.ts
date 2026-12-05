import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getPickerState, selectChoiceWithDestinationPicker, insertTextIntoDestinationInput } from "./destination-picker-helpers.ts";

async function assertTypingPartOfNodeTextFiltersTheList() {
    // Step: type part of a node text, in another letter case.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("BANANA S");
    // Step: only the node with that text is listed.
    assert.deepEqual((await getPickerState()).listTexts, ["Banana split (B_BANANA)"]);
}

async function assertTypingPartOfNodeIdFiltersTheList() {
    // Step: type part of a node id that is not in the node text.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("cherry_p");
    // Step: the node with that id is listed.
    assert.deepEqual((await getPickerState()).listTexts, ["Cherry (B_CHERRY_PIE)"]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_typing_part_of_a_node_text_filters_the_list", assertTypingPartOfNodeTextFiltersTheList);
    test("test_destination_picker_typing_part_of_a_node_id_filters_the_list", assertTypingPartOfNodeIdFiltersTheList);
}

if (import.meta.main) {
    main();
}
