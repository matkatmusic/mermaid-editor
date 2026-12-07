import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { getSource,executeMouseDrag, getNodeScreenBox, loadSource, dispatchMousePressAndMove, readNodeSize, dispatchMouseRelease } from "../../../tests/actions/edit/nodeResizeHelpers.ts";

async function assertDraggingTheRightEdgeAddsTheMouseMovementToTheWidth() {
    // Scenario: dragging the right edge of B_START to the right by 80 px makes the block 80 wider.
    await loadSource(getSource());
    // read the width before the drag and the place of the right edge.
    const before = await readNodeSize("B_START");
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    // drag the right edge 80 px to the right.
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 80, y: middleY });
    // the width grew by 80 px.
    const after = await readNodeSize("B_START");
    assert.ok(Math.abs(after.width - (before.width + 80)) < 1.5, JSON.stringify({ before, after }));
}

async function assertTheDashedOutlineShowsDuringTheDragAndIsGoneAfterTheRelease() {
    // Scenario: the outline element exists only while the mouse button is down.
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    // press on the right edge and move 40 px to the right, without release.
    await dispatchMousePressAndMove({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 40, y: middleY });
    // the outline exists.
    assert.equal(await executeExpression<boolean>("document.getElementById('nodeResizeOutline') !== null"), true);
    // release the mouse button.
    await dispatchMouseRelease(box.right - 2 + 40, middleY);
    // the outline is gone.
    assert.equal(await executeExpression<boolean>("document.getElementById('nodeResizeOutline') === null"), true);
}

async function assertTheCursorIsNotChangedWhileADragIsRunning() {
    // Scenario: moving the mouse away from the block edge during a drag leaves the resize cursor as it was.
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    // press on the right edge, and move 40 px away from any edge.
    await dispatchMousePressAndMove({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 40, y: middleY });
    // the cursor is still the resize cursor of the right edge.
    assert.equal(await executeExpression<string>("document.getElementById('output').style.cursor"), "ew-resize");
    await dispatchMouseRelease(box.right - 2 + 40, middleY);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_dragging_the_right_edge_adds_the_mouse_movement_to_the_width", assertDraggingTheRightEdgeAddsTheMouseMovementToTheWidth);
    test("test_the_dashed_outline_shows_during_the_drag_and_is_gone_after_the_release", assertTheDashedOutlineShowsDuringTheDragAndIsGoneAfterTheRelease);
    test("test_the_cursor_is_not_changed_while_a_drag_is_running", assertTheCursorIsNotChangedWhileADragIsRunning);
}

if (import.meta.main) {
    main();
}
