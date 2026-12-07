/* eslint-disable check-file/filename-naming-convention -- the filename matches the node-resize-helpers.ts naming of the sibling files, and a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, getHighlightedNodeIds, Modifier } from "../../real-input.ts";
import { getSource,executeMouseDrag, getNodeScreenBox, loadSource, moveMouse, dispatchMousePress, readSizeLine, dispatchMouseRelease } from "./nodeResizeHelpers.ts";

async function assertAPlainClickStillSelectsAndAPressOnAnEdgeWithoutMovementSelectsWithoutResizing() {
    await loadSource(getSource());
    await dispatchMouseClickOnNode("B_START");
    assert.deepEqual(await getHighlightedNodeIds(), ["B_START"]);
    const box = await getNodeScreenBox("B_END");
    const middleY = (box.top + box.bottom) / 2;
    await moveMouse(box.right - 2, middleY);
    await dispatchMousePress(box.right - 2, middleY);
    await dispatchMouseRelease(box.right - 2, middleY);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_END"]);
    assert.equal(await readSizeLine("B_END"), undefined);
}

async function assertAResizeDoesNotSwallowTheNextClick() {
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 40, y: middleY });
    await dispatchMouseClickOnNode("B_END");
    assert.deepEqual(await getHighlightedNodeIds(), ["B_END"]);
}

async function assertCmdClickStillMultiSelectsAndACmdPressOnAnEdgeDoesNotResize() {
    await loadSource(getSource());
    await dispatchMouseClickOnNode("B_START");
    await dispatchMouseClickOnNode("B_END", Modifier.Meta);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_END", "B_START"]);
    const box = await getNodeScreenBox("B_END");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 60, y: middleY }, Modifier.Meta);
    assert.equal(await readSizeLine("B_END"), undefined);
}

async function assertADragThatStartsInTheMiddleOfANodeDoesNotResize() {
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: middleX, y: middleY },{ x: middleX + 80, y: middleY + 40 });
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":300,"height":100}');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_plain_click_still_selects_and_a_press_on_an_edge_without_movement_selects_without_resizing", assertAPlainClickStillSelectsAndAPressOnAnEdgeWithoutMovementSelectsWithoutResizing);
    test("test_a_resize_does_not_swallow_the_next_click", assertAResizeDoesNotSwallowTheNextClick);
    test("test_cmd_click_still_multi_selects_and_a_cmd_press_on_an_edge_does_not_resize", assertCmdClickStillMultiSelectsAndACmdPressOnAnEdgeDoesNotResize);
    test("test_a_drag_that_starts_in_the_middle_of_a_node_does_not_resize", assertADragThatStartsInTheMiddleOfANodeDoesNotResize);
}

if (import.meta.main) {
    main();
}
