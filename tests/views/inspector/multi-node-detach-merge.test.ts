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

const NODES = [
    "flowchart TD",
    '  B_A["A"]',
    '  B_B["B"]',
    '  B_C["C"]',
    '  B_P["P"]',
];
const CHAIN = [...NODES, '  B_A -- "go" --> B_B', "  B_B --> B_C"];
const DETACHED = [...NODES, '  B_A -- "go" --> B_C', "  B_B --> B_C"];

async function startWithSelection(lines: string[], firstId: string, ...moreIds: string[]) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: "PUT", body: lines.join("\n") });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await clickNodeWithMouse(firstId);
    for (const id of moreIds)
        await clickNodeWithMouse(id, Modifier.Meta);
}

// The two buttons moved into the right-click menu (task 188).
const MENU_ACTION_BY_BUTTON_SELECTOR: Record<string, string> = { "#multiDetachBtn": "detach-node", "#multiMergeBtn": "merge-node" };

async function clickAndWait(selector: string) {
    const menuAction = MENU_ACTION_BY_BUTTON_SELECTOR[selector];
    if (menuAction) {
        await clickInspectorAction(menuAction);
        return;
    }
    await dispatchClickWithMouse(selector);
    await executeExpression("editorActionPromise");
}

function readBodyLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n%%%%====')[0].split('\\n')");
}

function readButton(id: string) {
    return executeExpression<[boolean, boolean, string]>(`(() => { const button = document.getElementById('${id}'); return [button.checkVisibility({ visibilityProperty: true }), button.disabled, button.title]; })()`);
}

function readHistoryLength() {
    return executeExpression<number>("state.editorHistory.length");
}

for (const ids of [["B_A", "B_B", "B_C"], ["B_C", "B_A", "B_B"]] as const) {
    test(`test_detach_takes_the_middle_node_out_of_the_chain_selected_${ids.join("_")}`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection(CHAIN, firstId, ...moreIds);
        const lengthBefore = await readHistoryLength();
        await clickAndWait("#multiDetachBtn");
        assert.deepEqual(await readBodyLines(), DETACHED);
        assert.equal(await readHistoryLength(), lengthBefore + 1);
        assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), ids.join("\n"));
    });
}

test("test_detach_writes_the_arrows_of_one_chain_line_on_two_lines", async () => {
    await startWithSelection([...NODES, "  B_A --> B_B --> B_C"], "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...NODES, "  B_A --> B_C", "  B_B --> B_C"]);
});

test("test_detach_keeps_the_other_arrows_of_a_decision", async () => {
    const lines = [...NODES, '  Q_A{"A?"}', "  Q_A --> B_B", "  Q_A --> B_P", "  B_B --> B_C"];
    await startWithSelection(lines, "Q_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), [...NODES, '  Q_A{"A?"}', "  Q_A --> B_C", "  Q_A --> B_P", "  B_B --> B_C"]);
});

test("test_one_undo_takes_a_detach_back", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    assert.deepEqual(await readBodyLines(), DETACHED);
    await clickAndWait("#editorUndoBtn");
    assert.deepEqual(await readBodyLines(), CHAIN);
});

test("test_two_fast_pushes_of_the_detach_button_are_one_step", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // await executeExpression("multiDetachBtn.click(); multiDetachBtn.click(); editorActionPromise");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"detach-node\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.deepEqual(await readBodyLines(), DETACHED);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_a_second_click_at_the_place_of_the_detach_item_keeps_the_detach", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // const center = await executeExpression<{ x: number; y: number }>("(() => { const rect = multiDetachBtn.getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
    await openActionMenuOnSelection();
    const center = await executeExpression<{ x: number; y: number }>("(() => { const rect = document.querySelector('#viewportMenu button[data-menu-action=\"detach-node\"]').getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount });
        await executeExpression("editorActionPromise");
    }
    assert.deepEqual(await readBodyLines(), DETACHED);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

test("test_a_single_push_at_the_same_place_after_a_detach_merges_again", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    await clickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), CHAIN);
});

// Disabled: the menu items have no tooltip (task 188).
// test("test_the_detach_button_tells_which_node_it_takes_out", async () => {
//     await startWithSelection(CHAIN, "B_C", "B_B", "B_A");
//     assert.deepEqual(await readButton("multiDetachBtn"), [true, false, "Detach: take B_B out of the chain B_A --> B_B --> B_C"]);
// });

const CHAIN_REFUSAL = "Detach needs 3 nodes in one chain: A --> B --> C";
for (const [name, lines, ids, refusal] of [
    ["two_nodes", CHAIN, ["B_A", "B_B"], "Detach needs exactly 3 selected nodes"],
    ["three_nodes_with_no_chain", CHAIN, ["B_A", "B_B", "B_P"], CHAIN_REFUSAL],
    ["a_chain_that_closes_to_a_ring", [...CHAIN, "  B_C --> B_A"], ["B_A", "B_B", "B_C"], CHAIN_REFUSAL],
    ["a_choice", [...NODES, '  Q_CHOICE_A_YES["Yes"]', "  Q_CHOICE_A_YES --> B_B", "  B_B --> B_C"], ["Q_CHOICE_A_YES", "B_B", "B_C"], "Detach does not work with a choice"],
] as const) {
    // test(`test_the_detach_button_is_off_for_${name}`, async () => {
    test(`test_the_detach_item_is_hidden_for_${name}`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection([...lines], firstId, ...moreIds);
        // assert.deepEqual(await readButton("multiDetachBtn"), [true, true, refusal]);
        // assert.equal((await readButton("multiDetachBtn"))[0], false, refusal);
        assert.equal(await isActionMenuItemShown("detach-node"), false, refusal);
    });
}

const A_HAS_A_PARENT = [...NODES, "  B_P --> B_A", "  B_A --> B_C", "  B_B --> B_C"];
const A_IN_THE_CHAIN_OF_P = [...NODES, "  B_P --> B_A", "  B_A --> B_B", "  B_B --> B_C"];

for (const [name, lines, ids, expected] of [
    ["detach_result_selected_A_first", DETACHED, ["B_A", "B_B", "B_C"], CHAIN],
    ["detach_result_with_the_child_selected_first", DETACHED, ["B_C", "B_A", "B_B"], CHAIN],
    ["detach_result_selected_B_first", DETACHED, ["B_B", "B_A", "B_C"], [...NODES, '  B_A -- "go" --> B_C', "  B_B --> B_A"]],
    ["one_parentless_node_selected_second", A_HAS_A_PARENT, ["B_A", "B_B", "B_C"], A_IN_THE_CHAIN_OF_P],
    ["one_parentless_node_selected_first", A_HAS_A_PARENT, ["B_B", "B_A", "B_C"], A_IN_THE_CHAIN_OF_P],
] as const) {
    test(`test_merge_of_${name}_puts_one_node_into_the_middle`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection([...lines], firstId, ...moreIds);
        const lengthBefore = await readHistoryLength();
        await clickAndWait("#multiMergeBtn");
        assert.deepEqual(await readBodyLines(), expected);
        assert.equal(await readHistoryLength(), lengthBefore + 1);
    });
}

test("test_detach_then_merge_of_the_same_selection_gives_the_first_text_again", async () => {
    await startWithSelection(CHAIN, "B_A", "B_B", "B_C");
    await clickAndWait("#multiDetachBtn");
    await clickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), CHAIN);
});

test("test_one_undo_takes_a_merge_back", async () => {
    await startWithSelection(DETACHED, "B_A", "B_B", "B_C");
    await clickAndWait("#multiMergeBtn");
    assert.deepEqual(await readBodyLines(), CHAIN);
    await clickAndWait("#editorUndoBtn");
    assert.deepEqual(await readBodyLines(), DETACHED);
});

test("test_two_fast_pushes_of_the_merge_button_are_one_step", async () => {
    await startWithSelection(DETACHED, "B_A", "B_B", "B_C");
    const lengthBefore = await readHistoryLength();
    // await executeExpression("multiMergeBtn.click(); multiMergeBtn.click(); editorActionPromise");
    await openActionMenuOnSelection();
    await executeExpression("(() => { const item = document.querySelector('#viewportMenu button[data-menu-action=\"merge-node\"]'); item.click(); item.click(); })(); editorActionPromise");
    assert.deepEqual(await readBodyLines(), CHAIN);
    assert.equal(await readHistoryLength(), lengthBefore + 1);
});

// Disabled: the menu items have no tooltip (task 188).
// test("test_the_merge_button_tells_which_node_goes_into_the_middle", async () => {
//     await startWithSelection(DETACHED, "B_A", "B_B", "B_C");
//     assert.deepEqual(await readButton("multiMergeBtn"), [true, false, "Merge: put B_B between B_A and B_C"]);
// });

const CHILD_REFUSAL = "Merge needs two of the 3 nodes to point to the third";
for (const [name, lines, ids, refusal] of [
    ["two_nodes", DETACHED, ["B_A", "B_B"], "Merge needs exactly 3 selected nodes"],
    ["a_chain", CHAIN, ["B_A", "B_B", "B_C"], CHILD_REFUSAL],
    ["a_third_arrow_among_the_nodes", [...DETACHED, "  B_C --> B_A"], ["B_A", "B_B", "B_C"], CHILD_REFUSAL],
    ["two_nodes_that_have_parents", [...NODES, '  B_Q["Q"]', "  B_P --> B_A", "  B_Q --> B_B", "  B_A --> B_C", "  B_B --> B_C"], ["B_A", "B_B", "B_C"], "Merge needs a node without a parent: B_A and B_B both have one"],
    ["a_choice", [...NODES, '  Q_CHOICE_A_YES["Yes"]', "  Q_CHOICE_A_YES --> B_C", "  B_B --> B_C"], ["Q_CHOICE_A_YES", "B_B", "B_C"], "Merge does not work with a choice"],
] as const) {
    // test(`test_the_merge_button_is_off_for_${name}`, async () => {
    test(`test_the_merge_item_is_hidden_for_${name}`, async () => {
        const [firstId, ...moreIds] = ids;
        await startWithSelection([...lines], firstId, ...moreIds);
        // assert.deepEqual(await readButton("multiMergeBtn"), [true, true, refusal]);
        // assert.equal((await readButton("multiMergeBtn"))[0], false, refusal);
        assert.equal(await isActionMenuItemShown("merge-node"), false, refusal);
    });
}

// Disabled: the panel has no action buttons (task 188).
// test("test_every_multiple_node_button_lies_inside_the_inspector", async () => {
//     await startWithSelection(CHAIN, "B_A", "B_B");
//     const outsideIds = await executeExpression<string[]>("(() => { const panel = nodeInspector.getBoundingClientRect(); return [...document.querySelectorAll('#multiNodeButtons button')].filter((button) => button.checkVisibility()).filter((button) => { const box = button.getBoundingClientRect(); return box.bottom > panel.bottom || box.right > panel.right; }).map((button) => button.id || button.dataset.action); })()");
//     assert.deepEqual(outsideIds, []);
// });
