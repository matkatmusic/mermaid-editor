import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { KeyName, dispatchKeyPress } from "../../real-input.ts";
import { dispatchMouseClickOnSelector, getPickerState, selectChoiceWithDestinationPicker, insertTextIntoDestinationInput } from "./destination-picker-helpers.ts";

async function assertClickOnResultSetsDestinationAndUndoRestoresIt() {
    // Step: type "banana" and click the result with the mouse.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("banana");
    await dispatchMouseClickOnSelector("#destinationList [role=\"option\"]");
    await executeExpression("window.editorActionPromise");
    // Step: the source links to B_BANANA, not B_END, and the input shows the new destination.
    const sourceAfterPick: string = await executeExpression("codeBox.value");
    assert.ok(sourceAfterPick.includes("Q_CHOICE_ASK_YES --> B_BANANA"), sourceAfterPick);
    assert.ok(!sourceAfterPick.includes("Q_CHOICE_ASK_YES --> B_END"), sourceAfterPick);
    assert.equal((await getPickerState()).inputValue, "Banana split (B_BANANA)");
    // Step: undo puts the old destination back.
    await executeExpression("document.getElementById('editorUndoBtn').click()");
    await executeExpression("window.editorActionPromise");
    const sourceAfterUndo: string = await executeExpression("codeBox.value");
    assert.ok(sourceAfterUndo.includes("Q_CHOICE_ASK_YES --> B_END"), sourceAfterUndo);
}

async function assertArrowDownAndEnterPickTheHighlightedResult() {
    // Step: type "cherry", press Arrow Down to highlight the first result, then press Enter.
    await selectChoiceWithDestinationPicker();
    await insertTextIntoDestinationInput("cherry");
    await dispatchKeyPress(KeyName.ArrowDown);
    assert.equal((await getPickerState()).highlightedText, "Cherry (B_CHERRY_PIE)");
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // Step: the source links the choice to B_CHERRY_PIE.
    const source: string = await executeExpression("codeBox.value");
    assert.ok(source.includes("Q_CHOICE_ASK_YES --> B_CHERRY_PIE"), source);
}

function registerDestinationPickerPickTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_click_on_a_result_sets_the_destination_and_undo_restores_it", assertClickOnResultSetsDestinationAndUndoRestoresIt);
    test("test_destination_picker_arrow_down_and_enter_pick_the_highlighted_result", assertArrowDownAndEnterPickTheHighlightedResult);
}

describe("destination picker pick", registerDestinationPickerPickTests);
