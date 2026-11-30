import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction } from "../../cdp.ts";
// import { openEditorDrawer, selectEditorNode } from "../../editor-helpers.ts";
import { openEditorDrawer, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { KeyName, Modifier, clickNodeWithMouse } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const DIAGRAM = [
    'flowchart TD',
    '  B_TOP["Top"]',
    '  B_MIDDLE["Middle"]',
    '  B_END["End"]',
    '  Q_ASK{"Ask?"}',
    '  Q_CHOICE_ASK_YES["Yes"]',
    '  Q_CHOICE_ASK_NO["No"]',
    '  B_AFTER_YES["After yes"]',
    '  B_AFTER_NO["After no"]',
    '  B_TOP --> B_MIDDLE --> B_END',
    '  B_END --> Q_ASK',
    '  Q_ASK --> Q_CHOICE_ASK_YES',
    '  Q_ASK --> Q_CHOICE_ASK_NO',
    '  Q_CHOICE_ASK_YES --> B_AFTER_YES',
    '  Q_CHOICE_ASK_NO -- "later" --> B_AFTER_NO',
].join('\n');

const ALL_ARROWS = [
    'B_END>Q_ASK', 'B_MIDDLE>B_END', 'B_TOP>B_MIDDLE', 'Q_ASK>Q_CHOICE_ASK_NO', 'Q_ASK>Q_CHOICE_ASK_YES',
    'Q_CHOICE_ASK_NO>B_AFTER_NO', 'Q_CHOICE_ASK_YES>B_AFTER_YES',
];

async function openDiagram() {
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: DIAGRAM });
    await executeAndWaitForRender(() => executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`));
}

function readDrawnArrows() {
    return executeExpression<string[]>(`(() => {
        const ids = [...getEditorGraph().nodes.keys()];
        const drawn = [...document.querySelectorAll('#diagram path.flowchart-link')].map((path) => path.dataset.id);
        const arrows = [];
        for (const from of ids)
            for (const to of ids)
                if (drawn.some((id) => id.startsWith('L_' + from + '_' + to + '_')))
                    arrows.push(from + '>' + to);
        return arrows.sort();
    })()`);
}

function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

function listLinesWithout(...removedLines: string[]) {
    return DIAGRAM.split('\n').filter((line) => !removedLines.includes(line));
}

async function disconnectByButton(id: string) {
    await selectEditorNode(id);
    await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-disconnect-child"]').click()`);
    await waitForEditorAction();
}

async function pressDeleteKey(key: typeof KeyName.Delete | typeof KeyName.Backspace, modifiers: number) {
    const keyEvent = { key, code: key, windowsVirtualKeyCode: key === "Delete" ? 46 : 8, modifiers };
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...keyEvent });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...keyEvent });
    await waitForEditorAction();
}

test("test_the_two_remove_buttons_come_first_with_their_names", async () => {
    await openDiagram();
    await selectEditorNode("B_MIDDLE");
    const buttons = await executeExpression(`[...document.querySelectorAll('#nodeInspectorButtonsRow button[data-action]')].slice(0, 2).map((button) => [button.dataset.action, button.title, button.getAttribute('aria-label')])`);
    assert.deepEqual(buttons, [
        ['remove', 'Connect Parent to Child and Delete Node', 'Connect Parent to Child and Delete Node'],
        ['remove-disconnect-child', 'Disconnect Child and Delete Node', 'Disconnect Child and Delete Node'],
    ]);
});

test("test_disconnect_of_a_block_on_a_chain_line_keeps_the_other_arrow_of_the_line", async () => {
    await openDiagram();
    await disconnectByButton("B_TOP");
    assert.deepEqual(await readDrawnArrows(), ALL_ARROWS.filter((arrow) => arrow !== 'B_TOP>B_MIDDLE'));
});

test("test_disconnect_of_a_middle_block_removes_its_lines_and_adds_no_arrow_to_its_child", async () => {
    await openDiagram();
    await disconnectByButton("B_MIDDLE");
    assert.deepEqual(await readBodyLines(), listLinesWithout('  B_MIDDLE["Middle"]', '  B_TOP --> B_MIDDLE --> B_END'));
    assert.deepEqual(await readDrawnArrows(), ALL_ARROWS.filter((arrow) => !arrow.includes('B_MIDDLE')));
});

// Disabled: a choice cannot be removed alone.
test.skip("test_disconnect_of_a_choice_removes_its_arrows_and_keeps_the_block_after_it", async () => {
    await openDiagram();
    await disconnectByButton("Q_CHOICE_ASK_NO");
    assert.deepEqual(await readBodyLines(), listLinesWithout('  Q_CHOICE_ASK_NO["No"]', '  Q_ASK --> Q_CHOICE_ASK_NO', '  Q_CHOICE_ASK_NO -- "later" --> B_AFTER_NO'));
    assert.deepEqual(await readDrawnArrows(), ALL_ARROWS.filter((arrow) => !arrow.includes('Q_CHOICE_ASK_NO')));
});

test("test_disconnect_of_a_decision_removes_its_choices_and_keeps_the_blocks_after_them", async () => {
    await openDiagram();
    await disconnectByButton("Q_ASK");
    assert.deepEqual(await readBodyLines(), listLinesWithout(
        '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', '  B_END --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_ASK --> Q_CHOICE_ASK_NO', '  Q_CHOICE_ASK_YES --> B_AFTER_YES', '  Q_CHOICE_ASK_NO -- "later" --> B_AFTER_NO',
    ));
    assert.deepEqual(await readDrawnArrows(), ['B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
});

test("test_one_undo_brings_back_the_text_after_a_disconnect", async () => {
    await openDiagram();
    await disconnectByButton("Q_ASK");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
    assert.deepEqual(await readDrawnArrows(), ALL_ARROWS);
});

for (const key of [KeyName.Delete, KeyName.Backspace] as const) {
    // Ctrl is the command key only on Windows and Linux: platform-command-key.test.ts proves that case.
    // for (const [modifierName, modifier] of [["command", Modifier.Meta], ["control", Modifier.Control]] as const) {
    for (const [modifierName, modifier] of [["command", Modifier.Meta]] as const) {
        test(`test_${modifierName}_${key}_in_the_diagram_view_disconnects_the_selected_block`, async () => {
            await openDiagram();
            await clickNodeWithMouse("B_MIDDLE");
            await pressDeleteKey(key, modifier);
            assert.deepEqual(await readDrawnArrows(), ALL_ARROWS.filter((arrow) => !arrow.includes('B_MIDDLE')));
        });
    }

    test(`test_${key}_alone_in_the_diagram_view_connects_the_parent_to_the_child`, async () => {
        await openDiagram();
        await clickNodeWithMouse("B_MIDDLE");
        await pressDeleteKey(key, Modifier.None);
        assert.deepEqual(await readDrawnArrows(), [...ALL_ARROWS.filter((arrow) => !arrow.includes('B_MIDDLE')), 'B_TOP>B_END'].sort());
    });
}

function readDecisionAndChoiceIds() {
    return executeExpression<string[]>("[...getEditorGraph().nodes.keys()].filter((id) => id.startsWith('Q_'))");
}

test("test_connect_of_a_decision_removes_the_decision_and_its_choice_blocks", async () => {
    await openDiagram();
    await clickNodeWithMouse("Q_ASK");
    await pressDeleteKey(KeyName.Delete, Modifier.None);
    assert.deepEqual(await readDecisionAndChoiceIds(), []);
    assert.deepEqual(await readDrawnArrows(), ['B_END>B_AFTER_YES', 'B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
});

test("test_connect_of_a_decision_whose_kept_choice_has_no_child_leaves_no_choice_block", async () => {
    await openDiagram();
    await setEditorSource(listLinesWithout('  Q_CHOICE_ASK_YES --> B_AFTER_YES').join('\n'));
    await clickNodeWithMouse("Q_ASK");
    await pressDeleteKey(KeyName.Delete, Modifier.None);
    assert.deepEqual(await readDecisionAndChoiceIds(), []);
    assert.deepEqual(await readDrawnArrows(), ['B_MIDDLE>B_END', 'B_TOP>B_MIDDLE']);
});

async function openLines(lines: string[]) {
    await openDiagram();
    await setEditorSource(lines.join('\n'));
}

async function removeWithDeleteKey(lines: string[], id: string) {
    await openLines(lines);
    await clickNodeWithMouse(id);
    await pressDeleteKey(KeyName.Delete, Modifier.None);
}

// The text itself: a drawing does not show an arrow to a removed id.
async function readArrowLines() {
    return (await readBodyLines()).filter((line) => line.includes('-->')).sort();
}

const FOUR_BLOCKS = ['flowchart TD', '  B_A["A"]', '  B_B["B"]', '  B_C["C"]', '  B_D["D"]'];
const ONE_DECISION = ['flowchart TD', '  B_A["A"]', '  B_C["C"]', '  B_D["D"]', '  B_O["O"]', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]'];

test("test_connect_of_a_block_on_a_chain_line_keeps_the_other_arrow_of_the_line", async () => {
    await removeWithDeleteKey([...FOUR_BLOCKS, '  B_A --> B_B --> B_C --> B_D'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C', '  B_C --> B_D']);
});

test("test_connect_of_a_decision_keeps_the_other_arrows_of_its_chain_lines", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_O --> B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C', '  B_C --> B_D', '  B_O --> B_A']);
});

// Disabled: a choice cannot be removed alone.
test.skip("test_connect_of_a_choice_keeps_the_other_arrow_of_its_chain_line", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D'], "Q_CHOICE_ASK_YES");
    assert.deepEqual(await readArrowLines(), ['  B_C --> B_D']);
});

test("test_remove_choice_keeps_the_other_arrow_of_its_chain_line", async () => {
    await openLines([...ONE_DECISION, '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D']);
    await removeChoiceByButton("Q_CHOICE_ASK_YES");
    assert.deepEqual(await readArrowLines(), ['  B_C --> B_D']);
});

test("test_remove_choices_keeps_the_other_arrow_of_a_chain_line", async () => {
    await openLines([...ONE_DECISION, '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C --> B_D']);
    await selectEditorNode("Q_ASK");
    await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-choices"]').click()`);
    await waitForEditorAction();
    assert.deepEqual(await readArrowLines(), ['  B_C --> B_D']);
});

test("test_connect_of_a_block_keeps_the_text_of_the_arrow_into_it", async () => {
    await removeWithDeleteKey([...FOUR_BLOCKS, '  B_A -- "go" --> B_B', '  B_B --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
});

test("test_connect_of_a_decision_keeps_the_text_of_the_arrow_into_it", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A -- "go" --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
});

test("test_connect_of_a_block_with_an_arrow_to_itself_leaves_no_arrow_to_it", async () => {
    await removeWithDeleteKey([...FOUR_BLOCKS, '  B_A --> B_B', '  B_B --> B_B'], "B_B");
    assert.deepEqual(await readArrowLines(), []);
});

test("test_connect_of_a_decision_with_an_arrow_to_itself_keeps_the_path_of_its_first_choice", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A --> Q_ASK', '  Q_ASK --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
});

const TWO_CHOICES = [...ONE_DECISION, '  Q_CHOICE_ASK_NO["No"]', '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_ASK --> Q_CHOICE_ASK_NO', '  Q_CHOICE_ASK_YES --> B_C'];

for (const [caseName, arrow] of [
    ["an_arrow_into_a_dropped_choice", '  B_O --> Q_CHOICE_ASK_NO'],
    ["an_arrow_into_the_kept_choice", '  B_O --> Q_CHOICE_ASK_YES'],
    ["a_choice_that_leads_back_to_it", '  Q_CHOICE_ASK_NO --> Q_ASK'],
] as const) {
    test(`test_connect_of_a_decision_with_${caseName}_leaves_no_arrow_to_a_removed_node`, async () => {
        await removeWithDeleteKey([...TWO_CHOICES, arrow], "Q_ASK");
        assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
    });
}

test("test_connect_of_a_decision_whose_kept_choice_leads_back_to_it_leaves_no_arrow_to_a_removed_node", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> Q_ASK'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), []);
});

// A block can lead to only one node.
test("test_connect_of_a_decision_whose_kept_choice_has_two_children_gives_a_block_parent_the_first_child", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C', '  Q_CHOICE_ASK_YES --> B_D'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A --> B_C']);
});

// const CHOICE_REFUSAL = 'Use "Remove choices" on the decision to remove a choice.';
const CHOICE_REFUSAL = 'Select one choice to use "Remove choice", or use "Remove choices" on the decision.';

// test("test_the_two_remove_buttons_are_disabled_for_a_selected_choice", async () => {
//     await openDiagram();
//     await selectEditorNode("Q_CHOICE_ASK_NO");
//     const buttons = await executeExpression(`[...document.querySelectorAll('#nodeInspectorButtonsRow button[data-action^="remove"]')].map((button) => [button.disabled, button.title])`);
//     assert.deepEqual(buttons, [[true, CHOICE_REFUSAL], [true, CHOICE_REFUSAL]]);
// });

function readInspectorRemoveButtons() {
    return executeExpression(`[...document.querySelectorAll('#nodeInspectorButtonsRow button[data-action^="remove"]')].map((button) => [button.dataset.action, button.title])`);
}

async function removeChoiceByButton(id: string) {
    await selectEditorNode(id);
    await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-choice"]').click()`);
    await waitForEditorAction();
}

test("test_a_selected_choice_shows_only_the_remove_choice_button_to_remove_it", async () => {
    await openDiagram();
    await selectEditorNode("Q_CHOICE_ASK_NO");
    assert.deepEqual(await readInspectorRemoveButtons(), [["remove-choice", "Remove choice"]]);
});

test("test_a_selected_static_block_shows_no_remove_choice_button", async () => {
    await openDiagram();
    await selectEditorNode("B_MIDDLE");
    assert.equal(await executeExpression(`document.querySelector('#nodeInspectorButtonsRow button[data-action="remove-choice"]')`), null);
});

test("test_remove_choice_removes_only_the_choice_and_its_arrows", async () => {
    await openDiagram();
    await removeChoiceByButton("Q_CHOICE_ASK_NO");
    assert.deepEqual(await readDrawnArrows(), ALL_ARROWS.filter((arrow) => !arrow.includes('Q_CHOICE_ASK_NO')));
    assert.equal(await executeExpression("getEditorGraph().nodes.has('B_AFTER_NO')"), true);
});

test("test_remove_choice_is_one_undo_step", async () => {
    await openDiagram();
    await removeChoiceByButton("Q_CHOICE_ASK_NO");
    assert.equal(await executeExpression("getEditorGraph().nodes.has('Q_CHOICE_ASK_NO')"), false);
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
});

function readMultiNodeRemoveButtons() {
    return executeExpression("[...document.querySelectorAll('#multiNodeButtons button[data-action]')].map((button) => [button.disabled, button.title])");
}

test("test_the_two_multiple_node_remove_buttons_are_disabled_when_a_choice_is_selected", async () => {
    await openDiagram();
    await clickNodeWithMouse("B_MIDDLE");
    await clickNodeWithMouse("Q_CHOICE_ASK_NO", Modifier.Meta);
    assert.deepEqual(await readMultiNodeRemoveButtons(), [[true, CHOICE_REFUSAL], [true, CHOICE_REFUSAL]]);
});

test("test_the_two_multiple_node_remove_buttons_work_again_without_a_choice", async () => {
    await openDiagram();
    await clickNodeWithMouse("B_MIDDLE");
    await clickNodeWithMouse("Q_CHOICE_ASK_NO", Modifier.Meta);
    await clickNodeWithMouse("Q_CHOICE_ASK_NO", Modifier.Meta);
    await clickNodeWithMouse("B_END", Modifier.Meta);
    assert.deepEqual(await readMultiNodeRemoveButtons(), [
        [false, 'Connect Parent to Child and Delete Node'],
        [false, 'Disconnect Child and Delete Node'],
    ]);
});

for (const [keyName, modifier] of [["delete", Modifier.None], ["command_delete", Modifier.Meta]] as const) {
    test(`test_${keyName}_on_a_choice_changes_no_text`, async () => {
        await openDiagram();
        await clickNodeWithMouse("Q_CHOICE_ASK_NO");
        await pressDeleteKey(KeyName.Delete, modifier);
        assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
    });

    test(`test_${keyName}_on_a_block_and_a_choice_changes_no_text`, async () => {
        await openDiagram();
        await clickNodeWithMouse("B_MIDDLE");
        await clickNodeWithMouse("Q_CHOICE_ASK_NO", Modifier.Meta);
        await pressDeleteKey(KeyName.Delete, modifier);
        assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
    });
}

test("test_connect_of_a_block_gives_the_new_arrow_the_text_of_the_arrow_out", async () => {
    await removeWithDeleteKey([...FOUR_BLOCKS, '  B_A --> B_B', '  B_B -- "next" --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "next" --> B_C']);
});

test("test_connect_of_a_block_with_two_arrow_texts_keeps_the_text_of_the_arrow_in", async () => {
    await removeWithDeleteKey([...FOUR_BLOCKS, '  B_A -- "go" --> B_B', '  B_B -- "next" --> B_C'], "B_B");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "go" --> B_C']);
});

test("test_connect_of_a_decision_gives_the_new_arrow_the_text_of_the_arrow_out_of_its_kept_choice", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A --> Q_ASK', '  Q_ASK --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES -- "next" --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "next" --> B_C']);
});

test("test_connect_of_a_decision_keeps_the_text_of_the_arrow_to_its_kept_choice", async () => {
    await removeWithDeleteKey([...ONE_DECISION, '  B_A --> Q_ASK', '  Q_ASK -- "yes" --> Q_CHOICE_ASK_YES', '  Q_CHOICE_ASK_YES --> B_C'], "Q_ASK");
    assert.deepEqual(await readArrowLines(), ['  B_A -- "yes" --> B_C']);
});

test("test_command_delete_removes_every_selected_block_with_one_undo_step", async () => {
    await openDiagram();
    await clickNodeWithMouse("B_AFTER_YES");
    await clickNodeWithMouse("B_AFTER_NO", Modifier.Meta);
    await pressDeleteKey(KeyName.Delete, Modifier.Meta);
    assert.deepEqual(await executeExpression("['B_AFTER_YES', 'B_AFTER_NO'].filter((id) => getEditorGraph().nodes.has(id))"), []);
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
});

test("test_command_delete_in_a_text_box_removes_no_block", async () => {
    await openDiagram();
    await clickNodeWithMouse("B_MIDDLE");
    await executeExpression("document.getElementById('nodeTextInput').focus()");
    await pressDeleteKey(KeyName.Delete, Modifier.Meta);
    assert.deepEqual(await readBodyLines(), DIAGRAM.split('\n'));
});
