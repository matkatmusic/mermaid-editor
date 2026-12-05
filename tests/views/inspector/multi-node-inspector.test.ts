import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";

async function resetEditorWithNoSelection() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
}

async function selectBlocks(firstId: string, ...moreIds: string[]) {
    await dispatchMouseClickOnNode(firstId);
    for (const id of moreIds)
        await dispatchMouseClickOnNode(id, Modifier.Meta);
}

function isShown(id: string) {
    return executeExpression<boolean>(`document.getElementById('${id}').checkVisibility({ visibilityProperty: true })`);
}

function readInspectorHeight() {
    return executeExpression<number>("document.getElementById('nodeInspector').getBoundingClientRect().height");
}

async function assertOneSelectedBlockShowsTheSingleNodeInspectorOnly() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start");
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [true, false]);
}

async function assertTwoSelectedBlocksShowTheMultipleNodeInspector() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [false, true]);
}

async function assertTheMultipleNodeInspectorIsNotDimmed() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('nodeInspector')).opacity"), "1");
}

async function assertTheListShowsTheSelectedIdsOnePerLineInSelectionOrder() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_LetGo", "Q_Q1", "B_Start");
    assert.equal(await executeExpression("document.getElementById('multiNodeIdList').value"), "B_LetGo\nQ_Q1\nB_Start");
}

async function assertTheListIsAReadOnlyTextBox() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    assert.deepEqual(JSON.parse(await executeExpression<string>("JSON.stringify([document.getElementById('multiNodeIdList').tagName, document.getElementById('multiNodeIdList').readOnly])")), ["TEXTAREA", true]);
}

async function assertTheListTakes40PercentAndTheActionsTake60Percent() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    const share = await executeExpression<number>(`(() => {
        const listWidth = document.getElementById('multiNodeIdList').getBoundingClientRect().width;
        const actionsWidth = document.getElementById('multiNodeActions').getBoundingClientRect().width;
        return Math.round(100 * listWidth / (listWidth + actionsWidth));
    })()`);
    assert.equal(share, 40);
}

async function assertTheMultipleNodeInspectorKeepsTheHeightOfTheSingleInspector(id: string) {
    await resetEditorWithNoSelection();
    await selectBlocks(id);
    const singleHeight = await readInspectorHeight();
    await dispatchMouseClickOnNode("B_LetGo", Modifier.Meta);
    assert.equal(await readInspectorHeight(), singleHeight);
}

async function assertTheMultipleNodeInspectorCoversTheWholeInspector() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    const panelHeight = await executeExpression<number>("document.getElementById('multiNodeInspector').getBoundingClientRect().height");
    assert.equal(panelHeight, await executeExpression("document.getElementById('nodeInspector').clientHeight"));
}

async function assertBackToOneSelectedBlockShowsTheSingleNodeInspectorAgain() {
    await resetEditorWithNoSelection();
    await selectBlocks("B_Start", "B_LetGo");
    await dispatchMouseClickOnNode("B_LetGo", Modifier.Meta);
    assert.deepEqual([await isShown("nodeNameInput"), await isShown("multiNodeInspector")], [true, false]);
}

function registerMultiNodeInspectorTests() {
    registerBrowserHooks(import.meta.url);
    test("test_one_selected_block_shows_the_single_node_inspector_only", assertOneSelectedBlockShowsTheSingleNodeInspectorOnly);
    test("test_two_selected_blocks_show_the_multiple_node_inspector_in_place_of_the_single_one", assertTwoSelectedBlocksShowTheMultipleNodeInspector);
    test("test_the_multiple_node_inspector_is_not_dimmed", assertTheMultipleNodeInspectorIsNotDimmed);
    test("test_the_list_shows_the_selected_ids_one_per_line_in_selection_order", assertTheListShowsTheSelectedIdsOnePerLineInSelectionOrder);
    test("test_the_list_is_a_read_only_text_box", assertTheListIsAReadOnlyTextBox);
    test("test_the_list_takes_40_percent_and_the_actions_take_60_percent", assertTheListTakes40PercentAndTheActionsTake60Percent);
    for (const id of ["B_Start", "Q_Q1"]) {
        test(`test_the_multiple_node_inspector_keeps_the_height_of_the_single_inspector_of_${id}`, assertTheMultipleNodeInspectorKeepsTheHeightOfTheSingleInspector.bind(null, id));
    }
    test("test_the_multiple_node_inspector_covers_the_whole_inspector", assertTheMultipleNodeInspectorCoversTheWholeInspector);
    test("test_back_to_one_selected_block_shows_the_single_node_inspector_again", assertBackToOneSelectedBlockShowsTheSingleNodeInspectorAgain);
}

describe("multi node inspector", registerMultiNodeInspectorTests);
