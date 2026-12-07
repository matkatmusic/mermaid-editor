import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getMinimumNodeHeight, getMinimumNodeWidth, getSource,executeMouseDrag, getNodeScreenBox, loadSource, readNodeSize, readSizeLine } from "./nodeResizeHelpers.ts";

function assertTheSizeLineHasTheMinimumSize(sizeLine: string) {
    const [, width, height] = sizeLine.match(/"width":(\d+),"height":(\d+)/)!;
    assert.ok(Math.abs(Number(width) - getMinimumNodeWidth()) < 1.5, sizeLine);
    assert.ok(Math.abs(Number(height) - getMinimumNodeHeight()) < 1.5, sizeLine);
}

async function assertADragCannotMakeTheNodeSmallerThanTheMinimum() {
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: box.bottom - 2 }, { x: box.right - 2 - 400, y: box.bottom - 2 - 400 });
    const after = await readNodeSize("B_START");
    assert.ok(Math.abs(after.width - getMinimumNodeWidth()) < 1.5, JSON.stringify(after));
    assert.ok(Math.abs(after.height - getMinimumNodeHeight()) < 1.5, JSON.stringify(after));
    assertTheSizeLineHasTheMinimumSize((await readSizeLine("B_START"))!);
    const middleXIsPositive = middleX > 0;
    const middleYIsPositive = middleY > 0;
    assert.ok(middleXIsPositive && middleYIsPositive);
}

async function setTheZoomTo150Percent() {
    for (let attempt = 0; attempt < 30; attempt++) {
        const level = await executeExpression("document.getElementById('zoomLevel').textContent");
        if (level === "150%")
            break;
        await executeExpression("document.getElementById('zoomInBtn').click()");
    }
}

async function assertTheDragAmountIsDividedByTheZoom() {
    // Scenario: at 150% zoom a mouse movement of 90 screen px is 60 px of node size.
    await loadSource(getSource());
    await setTheZoomTo150Percent();
    assert.equal(await executeExpression("document.getElementById('zoomLevel').textContent"), "150%");
    // await waitMilliseconds(300);
    const before = await readNodeSize("B_START");
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 90, y: middleY });
    const after = await readNodeSize("B_START");
    assert.ok(Math.abs(after.width - (before.width + 60)) < 1.5, JSON.stringify({ before, after }));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_drag_cannot_make_the_node_smaller_than_25_zero_characters_and_2_rows", assertADragCannotMakeTheNodeSmallerThanTheMinimum);
    test("test_the_drag_amount_is_divided_by_the_zoom", assertTheDragAmountIsDividedByTheZoom);
}

if (import.meta.main) {
    main();
}
