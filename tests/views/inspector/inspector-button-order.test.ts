import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";

// Disabled with the tests below: top-level code is not allowed. Re-enable inside a describe() block.
// registerBrowserHooks(import.meta.url, openEditorDrawer);

// The shown buttons of the picture button row, from left to right.
async function listShownButtonsLeftToRight(nodeId: string): Promise<string[]> {
    const source = 'flowchart TD\n  B_A["A"]\n  Q_ASK{"Ask?"}\n  Q_CHOICE_ASK_YES["yes"]\n  B_END["end"]\n  B_A --> Q_ASK\n  Q_ASK --> Q_CHOICE_ASK_YES\n  Q_CHOICE_ASK_YES --> B_END';
    await resetEditorFixture();
    await setEditorSource(source);
    await selectEditorNode(nodeId);
    return JSON.parse(await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeInspectorButtonsRow button')]
        .filter((button) => button.getClientRects().length > 0)
        .sort((first, second) => first.getBoundingClientRect().left - second.getBoundingClientRect().left)
        .map((button) => button.dataset.action ?? button.id))`));
}

// Disabled: the user removed these inspector buttons (commented out since 4a46576); tests/views/main-diagram/action-menu.test.ts covers the right-click menu items.
// test("test_a_static_block_shows_remove_then_static_then_decision_buttons_then_walk_back", async () => {
//     assert.deepEqual(await listShownButtonsLeftToRight("B_A"), [
//         "remove", "remove-disconnect-child",
//         "insert-static-after", "insert-static-before",
//         "insert-decision-after", "insert-decision-before", "add-decision-after",
//         "walkBackBtn",
//     ]);
// });
//
// test("test_a_decision_shows_remove_then_static_then_decision_buttons_then_walk_back", async () => {
//     assert.deepEqual(await listShownButtonsLeftToRight("Q_ASK"), [
//         "remove", "remove-disconnect-child",
//         "insert-static-before",
//         "remove-choices", "insert-decision-before", "add-choice",
//         "walkBackBtn",
//     ]);
// });
//
// test("test_remove_choices_and_add_choice_are_in_the_decision_group_of_a_decision", async () => {
//     // The decision group is the run of buttons between the static buttons and Walk back.
//     const buttons = await listShownButtonsLeftToRight("Q_ASK");
//     const decisionGroup = buttons.slice(buttons.indexOf("insert-static-before") + 1, buttons.indexOf("walkBackBtn"));
//     assert.deepEqual(decisionGroup, ["remove-choices", "insert-decision-before", "add-choice"]);
// });
//
// test("test_a_choice_shows_remove_then_static_then_decision_buttons_then_walk_back", async () => {
//     assert.deepEqual(await listShownButtonsLeftToRight("Q_CHOICE_ASK_YES"), [
//         // "remove", "remove-disconnect-child",
//         "remove-choice",
//         "insert-static-after", "add-static-after",
//         "insert-decision-after", "add-decision-after",
//         "walkBackBtn",
//     ]);
// });
