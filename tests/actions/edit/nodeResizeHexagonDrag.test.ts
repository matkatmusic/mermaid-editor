import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForEditorAction } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { Modifier } from "../../real-input.ts";
import { getSource,dispatchMouseDrag, getHexagonScreenBox, loadSource, moveMouse, readHexagonSize, readSizeLine } from "./nodeResizeHexagonHelpers.ts";

async function assertDraggingTheTopFlatEdgeChangesOnlyTheHeight() {
    await loadSource(getSource());
    const before = await readHexagonSize("Q_A");
    const box = await getHexagonScreenBox("Q_A");
    const middleX = (box.left + box.right) / 2;
    await dispatchMouseDrag({ x: middleX, y: box.top + 2 }, { x: middleX, y: box.top + 2 - 40 });
    const after = await readHexagonSize("Q_A");
    assert.ok(Math.abs(after.height - (before.height + 40)) < 1.5, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.width - before.width) < 1.5, JSON.stringify({ before, after }));
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":400,"height":160}');
}

async function assertDraggingTheRightPointChangesOnlyTheWidth() {
    await loadSource(getSource());
    const before = await readHexagonSize("Q_A");
    const box = await getHexagonScreenBox("Q_A");
    const middleY = (box.top + box.bottom) / 2;
    await dispatchMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 60, y: middleY });
    const after = await readHexagonSize("Q_A");
    assert.ok(Math.abs(after.width - (before.width + 60)) < 1.5, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.height - before.height) < 1.5, JSON.stringify({ before, after }));
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":460,"height":120}');
}

async function assertDraggingTheLeftPointToTheLeftMakesTheHexagonWider() {
    await loadSource(getSource());
    const box = await getHexagonScreenBox("Q_A");
    const middleY = (box.top + box.bottom) / 2;
    await dispatchMouseDrag({ x: box.left + 2, y: middleY }, { x: box.left + 2 - 50, y: middleY });
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":450,"height":120}');
}

async function assertAHexagonDragCannotGoBelowTheMinimumAndUndoRestoresTheSize() {
    await loadSource(getSource());
    const box = await getHexagonScreenBox("Q_A");
    const middleX = (box.left + box.right) / 2;
    await dispatchMouseDrag({ x: middleX, y: box.bottom - 2 }, { x: middleX, y: box.bottom - 2 - 400 });
    const after = await readHexagonSize("Q_A");
    assert.ok(Math.abs(after.height - 96) < 1.5, JSON.stringify(after));
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":400,"height":120}');
}

async function assertACmdPressOnAHexagonPointDoesNotResize() {
    await loadSource(getSource());
    const box = await getHexagonScreenBox("Q_A");
    const middleY = (box.top + box.bottom) / 2;
    await moveMouse(box.right - 2, middleY);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.right - 2, y: middleY, button: "left", buttons: 1, clickCount: 1, modifiers: Modifier.Meta });
    await moveMouse(box.right - 2 + 60, middleY, 1);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.right - 2 + 60, y: middleY, button: "left", buttons: 0, clickCount: 1, modifiers: Modifier.Meta });
    await waitForEditorAction();
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":400,"height":120}');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_dragging_the_top_flat_edge_changes_only_the_height", assertDraggingTheTopFlatEdgeChangesOnlyTheHeight);
    test("test_dragging_the_right_point_changes_only_the_width", assertDraggingTheRightPointChangesOnlyTheWidth);
    test("test_dragging_the_left_point_to_the_left_makes_the_hexagon_wider", assertDraggingTheLeftPointToTheLeftMakesTheHexagonWider);
    test("test_a_hexagon_drag_cannot_go_below_the_minimum_and_undo_restores_the_size", assertAHexagonDragCannotGoBelowTheMinimumAndUndoRestoresTheSize);
    test("test_a_cmd_press_on_a_hexagon_point_does_not_resize", assertACmdPressOnAHexagonPointDoesNotResize);
}

if (import.meta.main) {
    main();
}
