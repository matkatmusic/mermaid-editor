import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { clickNodeWithMouse, Modifier } from "../../real-input.ts";

registerBrowserHooks(import.meta.url);

async function startWithNoSelection() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
}

async function selectBlocks(firstId: string, ...moreIds: string[]) {
    await clickNodeWithMouse(firstId);
    for (const id of moreIds)
        await clickNodeWithMouse(id, Modifier.Meta);
}

function isShown(id: string) {
    return executeExpression<boolean>(`document.getElementById('${id}').checkVisibility({ visibilityProperty: true })`);
}

function readInspectorHeight() {
    return executeExpression<number>("document.getElementById('nodeInspector').getBoundingClientRect().height");
}

test("test_one_selected_block_shows_the_single_node_inspector_only", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start");
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [true, false]);
});

test("test_two_selected_blocks_show_the_multiple_node_inspector_in_place_of_the_single_one", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [false, true]);
});

test("test_the_multiple_node_inspector_is_not_dimmed", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('nodeInspector')).opacity"), "1");
});

test("test_the_list_shows_the_selected_ids_one_per_line_in_selection_order", async () => {
    await startWithNoSelection();
    await selectBlocks("B_LetGo", "Q_Q1", "B_Start");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_LetGo\nQ_Q1\nB_Start");
});

test("test_the_list_is_a_read_only_text_box", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.deepEqual(JSON.parse(await executeExpression<string>("JSON.stringify([document.getElementById('multiNodeIdList').tagName, document.getElementById('multiNodeIdList').readOnly])")), ["TEXTAREA", true]);
});

test("test_the_list_takes_40_percent_and_the_actions_take_60_percent", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    const share = await executeExpression<number>(`(() => {
        const listWidth = document.getElementById('multiNodeIdList').getBoundingClientRect().width;
        const actionsWidth = document.getElementById('multiNodeActions').getBoundingClientRect().width;
        return Math.round(100 * listWidth / (listWidth + actionsWidth));
    })()`);
    assert.equal(share, 40);
});

for (const id of ["B_Start", "Q_Q1"]) {
    test(`test_the_multiple_node_inspector_keeps_the_height_of_the_single_inspector_of_${id}`, async () => {
        await startWithNoSelection();
        await selectBlocks(id);
        const singleHeight = await readInspectorHeight();
        await clickNodeWithMouse("B_LetGo", Modifier.Meta);
        assert.equal(await readInspectorHeight(), singleHeight);
    });
}

test("test_the_multiple_node_inspector_covers_the_whole_inspector", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    const panelHeight = await executeExpression<number>("document.getElementById('multiNodeInspector').getBoundingClientRect().height");
    assert.equal(panelHeight, await executeExpression("document.getElementById('nodeInspector').clientHeight"));
});

test("test_back_to_one_selected_block_shows_the_single_node_inspector_again", async () => {
    await startWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    await clickNodeWithMouse("B_LetGo", Modifier.Meta);
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [true, false]);
});
