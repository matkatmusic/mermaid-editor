import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";
import { clickInspectorAction } from "../../inspector-helpers.ts";
import { isActionMenuItemShown, openActionMenuOnSelection } from "../../action-menu-helpers.ts";

registerBrowserHooks(import.meta.url);

const SOURCE = [
    "flowchart TD",
    '  B_ONE["One"]',
    '  B_TWO["Two"]',
    '  B_THREE["Three"]',
    '  B_FOUR["Four"]',
    '  B_LONE["Lone"]',
    '  B_SPARE["Spare"]',
    '  Q_A{"A?"}',
    '  Q_B{{"B?"}}',
    '  Q_CHOICE_A_YES["Yes"]',
    '  Q_CHOICE_B_YES["Yes"]',
    "  B_ONE --> B_TWO",
    "  B_TWO --> B_THREE",
    "  B_THREE --> B_FOUR",
    "  B_FOUR --> Q_A",
    "  Q_A --> Q_CHOICE_A_YES",
    "  Q_CHOICE_A_YES --> Q_B",
    "  Q_B --> Q_CHOICE_B_YES",
    "  classDef red fill:#ff0000",
    "  classDef blue fill:#0000ff",
    "  class B_ONE,B_TWO red",
    "  class B_THREE blue",
].join("\n");

async function startWithSelection(firstId: string, ...moreIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: SOURCE });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await clickNodeWithMouse(firstId);
    for (const id of moreIds)
        await clickNodeWithMouse(id, Modifier.Meta);
}

async function clickAndWait(selector: string) {
    await dispatchClickWithMouse(selector);
    await executeExpression("editorActionPromise");
}

async function chooseLevel(level: string) {
    await executeExpression(`(() => { const select = document.getElementById('multiNodeLevelSelect'); select.value = '${level}'; select.dispatchEvent(new Event('change')); })()`);
    await executeExpression("editorActionPromise");
}

function readGraphValues(expression: string, ids: string[]) {
    return executeExpression<unknown[]>(`${JSON.stringify(ids)}.map((id) => { const node = getEditorGraph().nodes.get(id); return ${expression}; })`);
}

function readSource() {
    return executeExpression<string>("codeBox.value");
}

async function readArrows() {
    return (await readSource()).split("\n").filter((line) => line.includes("-->")).map((line) => line.trim());
}

function readPressedAlignButtons() {
    return executeExpression<string[]>("[...document.querySelectorAll('#multiNodeAlignRow button[aria-pressed=\"true\"]')].map((button) => button.dataset.justification ?? button.dataset.alignment)");
}

function isShown(id: string) {
    return executeExpression<boolean>(`document.getElementById('${id}').checkVisibility({ visibilityProperty: true })`);
}

function readText(id: string) {
    return executeExpression<string>(`document.getElementById('${id}').textContent`);
}

function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}

test("test_a_level_goes_to_every_selected_block", async () => {
    await startWithSelection("B_ONE", "B_TWO", "B_THREE");
    await chooseLevel("3");
    assert.deepEqual(await readGraphValues("node.level", ["B_ONE", "B_TWO", "B_THREE", "B_FOUR"]), [3, 3, 3, null]);
});

test("test_a_level_for_three_blocks_is_one_undo_step", async () => {
    await startWithSelection("B_ONE", "B_TWO", "B_THREE");
    const lengthBefore = await readHistoryLength();
    await chooseLevel("3");
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_a_level_for_three_blocks_saves_the_file_one_time", async () => {
    await startWithSelection("B_ONE", "B_TWO", "B_THREE");
    await executeExpression("window.saveCount = 0; window.realFetch ??= window.fetch; window.fetch = (url, options) => { if (options?.method === 'PUT') window.saveCount += 1; return window.realFetch(url, options); }");
    await chooseLevel("3");
    assert.equal(await executeExpression("window.saveCount"), 1);
});

test("test_the_panel_keeps_the_selection_and_shows_the_new_level_after_a_change", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    await chooseLevel("4");
    assert.deepEqual(await executeExpression("[document.getElementById('multiNodeInspector').hidden, document.getElementById('multiNodeIdList').value, document.getElementById('multiNodeLevelSelect').value]"), [false, "B_ONE\nB_TWO", "4"]);
});

test("test_the_level_picker_is_empty_for_blocks_with_different_levels", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    await chooseLevel("2");
    await clickNodeWithMouse("B_THREE", Modifier.Meta);
    assert.equal(await executeExpression("document.getElementById('multiNodeLevelSelect').selectedIndex"), -1);
});

test("test_a_justification_goes_to_every_selected_block", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    await clickAndWait("#multiNodeAlignRow button[data-justification='right']");
    assert.deepEqual(await executeExpression(`[...codeBox.value.matchAll(/"blockId":"(B_\\w+)".*"justification":"right"/g)].map((match) => match[1]).sort()`), ["B_ONE", "B_TWO"]);
    assert.deepEqual(await readPressedAlignButtons(), ["right", "center"]);
});

test("test_an_alignment_goes_to_every_selected_block", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    await clickAndWait("#multiNodeAlignRow button[data-alignment='top']");
    assert.deepEqual(await executeExpression(`[...codeBox.value.matchAll(/"blockId":"(B_\\w+)".*"alignment":"top"/g)].map((match) => match[1]).sort()`), ["B_ONE", "B_TWO"]);
});

test("test_a_class_goes_to_every_selected_block_in_one_undo_step", async () => {
    await startWithSelection("B_ONE", "B_THREE", "B_FOUR");
    const lengthBefore = await readHistoryLength();
    await clickAndWait("#multiClassPickerBtn");
    await clickAndWait("#multiClassPickerList button[data-class-name='blue']");
    assert.deepEqual(await executeExpression("['B_ONE', 'B_THREE', 'B_FOUR'].map((id) => codeBox.value.split('\\n').some((line) => line.trim().startsWith('class ') && line.endsWith(' blue') && line.split(' ').at(-2).split(',').includes(id)))"), [true, true, true]);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
    assert.equal(await readText("multiClassPickerLabel"), "blue");
});

test("test_the_class_picker_shows_the_common_class", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    assert.equal(await readText("multiClassPickerLabel"), "red");
});

test("test_the_class_picker_is_empty_for_blocks_with_different_classes", async () => {
    await startWithSelection("B_ONE", "B_THREE");
    assert.equal(await readText("multiClassPickerLabel"), "");
});

test("test_the_class_picker_is_hidden_for_blocks_of_different_types", async () => {
    await startWithSelection("B_ONE", "Q_A");
    assert.equal(await isShown("multiNodeClassRow"), false);
});

test("test_the_shape_switch_shows_only_when_every_selected_block_is_a_decision", async () => {
    await startWithSelection("Q_A", "Q_B");
    assert.equal(await isShown("multiDecisionShapeRow"), true);
    await clickNodeWithMouse("B_ONE", Modifier.Meta);
    assert.equal(await isShown("multiDecisionShapeRow"), false);
});

test("test_the_shape_switch_is_mixed_for_different_shapes", async () => {
    await startWithSelection("Q_A", "Q_B");
    assert.equal(await executeExpression("document.getElementById('multiDecisionShapeSwitch').indeterminate"), true);
});

test("test_the_shape_switch_gives_every_selected_decision_one_shape_in_one_undo_step", async () => {
    await startWithSelection("Q_A", "Q_B");
    const lengthBefore = await readHistoryLength();
    await clickAndWait("#multiDecisionShapeSwitch");
    assert.deepEqual(await readGraphValues("node.isHexagon", ["Q_A", "Q_B"]), [false, false]);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_the_remove_button_removes_the_selected_blocks_and_connects_parent_to_child", async () => {
    await startWithSelection("B_TWO", "B_THREE");
    // await clickAndWait("#multiNodeButtons button[data-action='remove']");
    await clickInspectorAction("remove");
    assert.deepEqual(await readGraphValues("!!node", ["B_TWO", "B_THREE"]), [false, false]);
    assert.ok((await readArrows()).includes("B_ONE --> B_FOUR"));
});

test("test_the_disconnect_button_removes_the_selected_blocks_and_adds_no_arrow", async () => {
    await startWithSelection("B_TWO", "B_THREE");
    // await clickAndWait("#multiNodeButtons button[data-action='remove-disconnect-child']");
    await clickInspectorAction("remove-disconnect-child");
    assert.deepEqual(await readGraphValues("!!node", ["B_TWO", "B_THREE"]), [false, false]);
    assert.ok(!(await readArrows()).includes("B_ONE --> B_FOUR"));
});

test("test_the_swap_item_shows_for_two_static_blocks", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    assert.equal(await isActionMenuItemShown("swap-nodes"), true);
});

test("test_the_swap_item_is_hidden_for_three_static_blocks", async () => {
    await startWithSelection("B_ONE", "B_TWO", "B_THREE");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
});

test("test_the_swap_item_is_hidden_for_a_block_and_a_decision", async () => {
    await startWithSelection("B_ONE", "Q_A");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
});

test("test_the_swap_item_is_hidden_for_two_static_blocks_with_no_arrows", async () => {
    await startWithSelection("B_LONE", "B_SPARE");
    assert.equal(await isActionMenuItemShown("swap-nodes"), false);
});

test("test_the_swap_item_swaps_the_places_of_the_two_blocks_and_keeps_the_selection", async () => {
    await startWithSelection("B_TWO", "B_THREE");
    // await clickAndWait("#multiSwapBtn");
    await clickInspectorAction("swap-nodes");
    assert.deepEqual((await readArrows()).slice(0, 3), ["B_ONE --> B_THREE", "B_THREE --> B_TWO", "B_TWO --> B_FOUR"]);
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_TWO\nB_THREE");
});

test("test_the_link_item_shows_for_two_nodes", async () => {
    await startWithSelection("B_ONE", "Q_A");
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
});

test("test_the_link_item_is_hidden_for_three_nodes", async () => {
    await startWithSelection("B_ONE", "B_TWO", "B_THREE");
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
});

for (const [firstId, secondId] of [["Q_A", "Q_B"], ["Q_B", "Q_A"]] as const) {
    test(`test_the_link_item_adds_one_arrow_from_${firstId}_selected_first_to_${secondId}`, async () => {
        await startWithSelection(firstId, secondId);
        const arrowsBefore = await readArrows();
        const lengthBefore = await readHistoryLength();
        // await clickAndWait("#multiLinkBtn");
        await clickInspectorAction("link-nodes");
        assert.deepEqual((await readArrows()).sort(), [...arrowsBefore, `${firstId} --> ${secondId}`].sort());
        assert.equal(await readHistoryLength(), lengthBefore + 1);
        assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), `${firstId}\n${secondId}`);
    });
}

// function readLinkButtonPictureAndTooltip() {
//     return executeExpression<[boolean, string]>("[document.querySelector('#multiLinkBtn svg .cross') !== null, document.getElementById('multiLinkBtn').title]");
// }

test("test_the_link_item_replaces_the_arrow_out_of_a_static_block", async () => {
    await startWithSelection("B_ONE", "B_FOUR");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await clickInspectorAction("link-nodes");
    const expected = arrowsBefore.filter((arrow) => arrow !== "B_ONE --> B_TWO").concat("B_ONE --> B_FOUR");
    assert.deepEqual((await readArrows()).sort(), expected.sort());
    // getEditorGraph throws for an invalid diagram.
    await executeExpression("getEditorGraph() && mermaid.parse(codeBox.value)");
});

test("test_the_link_item_replaces_the_arrow_out_of_a_choice", async () => {
    await startWithSelection("Q_CHOICE_A_YES", "B_ONE");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await clickInspectorAction("link-nodes");
    const expected = arrowsBefore.filter((arrow) => arrow !== "Q_CHOICE_A_YES --> Q_B").concat("Q_CHOICE_A_YES --> B_ONE");
    assert.deepEqual((await readArrows()).sort(), expected.sort());
});

// Disabled: the Link item has no picture and no tooltip.
// test("test_the_link_button_shows_the_replace_picture_for_a_choice_with_an_arrow_out", async () => {
//     await startWithSelection("Q_CHOICE_A_YES", "B_ONE");
//     assert.deepEqual(await readLinkButtonPictureAndTooltip(), [true, "Link: replaces the arrow Q_CHOICE_A_YES --> Q_B"]);
// });

test("test_one_undo_takes_a_replaced_arrow_back", async () => {
    await startWithSelection("B_ONE", "B_FOUR");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiLinkBtn");
    await clickInspectorAction("link-nodes");
    assert.ok(!(await readArrows()).includes("B_ONE --> B_TWO"));
    await clickAndWait("#editorUndoBtn");
    assert.deepEqual(await readArrows(), arrowsBefore);
});

// Disabled: the Link item has no picture and no tooltip.
// test("test_the_link_button_shows_the_replace_picture_for_a_static_block_with_an_arrow_out", async () => {
//     await startWithSelection("B_ONE", "B_FOUR");
//     assert.deepEqual(await readLinkButtonPictureAndTooltip(), [true, "Link: replaces the arrow B_ONE --> B_TWO"]);
// });

for (const [firstId, secondId] of [["B_ONE", "B_TWO"], ["Q_A", "Q_CHOICE_A_YES"]] as const) {
    test(`test_the_link_item_is_hidden_when_${firstId}_is_already_linked_to_${secondId}`, async () => {
        await startWithSelection(firstId, secondId);
        assert.equal(await isActionMenuItemShown("link-nodes"), false);
    });
}

test("test_two_fast_clicks_of_the_link_item_add_the_arrow_one_time", async () => {
    await startWithSelection("B_ONE", "B_FOUR");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"link-nodes\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.equal((await readArrows()).filter((arrow) => arrow === "B_ONE --> B_FOUR").length, 1);
    assert.equal(await isActionMenuItemShown("link-nodes"), false);
});

test("test_the_link_item_shows_again_for_the_next_pair_after_a_linked_pair", async () => {
    await startWithSelection("B_ONE", "B_TWO");
    await clickNodeWithMouse("B_ONE");
    await clickNodeWithMouse("B_FOUR", Modifier.Meta);
    assert.equal(await isActionMenuItemShown("link-nodes"), true);
});

// Disabled: the Link item has no picture and no tooltip.
// for (const [name, firstId, secondId] of [["a_decision_selected_first", "Q_A", "Q_B"]] as const) {
//     test(`test_the_link_button_shows_the_add_picture_for_${name}`, async () => {
//         await startWithSelection("B_ONE", "B_FOUR");
//         await clickNodeWithMouse(firstId);
//         await clickNodeWithMouse(secondId, Modifier.Meta);
//         assert.deepEqual(await readLinkButtonPictureAndTooltip(), [false, "Link: add an arrow from the first selected node to the second"]);
//     });
// }

test("test_a_shift_click_on_a_second_node_adds_no_arrow", async () => {
    await startWithSelection("Q_A");
    const arrowsBefore = await readArrows();
    await clickNodeWithMouse("Q_B", Modifier.Shift);
    await executeExpression("editorActionPromise");
    assert.deepEqual(await readArrows(), arrowsBefore);
});

test("test_one_undo_takes_a_swap_back", async () => {
    await startWithSelection("B_TWO", "B_THREE");
    const arrowsBefore = await readArrows();
    // await clickAndWait("#multiSwapBtn");
    await clickInspectorAction("swap-nodes");
    await clickAndWait("#editorUndoBtn");
    assert.deepEqual(await readArrows(), arrowsBefore);
});
