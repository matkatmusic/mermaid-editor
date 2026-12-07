import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getMinimumNodeHeight, getSource,executeMouseDrag, getNodeScreenBox, loadSource, readNodeSize, readSizeLine } from "./nodeResizeHelpers.ts";

async function assertDraggingTheRightEdgeChangesOnlyTheWidthByTheMouseMovement() {
    await loadSource(getSource());
    const before = await readNodeSize("B_START");
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 80, y: middleY });
    const after = await readNodeSize("B_START");
    assert.ok(Math.abs(after.width - (before.width + 80)) < 1.5, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.height - before.height) < 1.5, JSON.stringify({ before, after }));
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":380,"height":100}');
}

async function assertABlockWithNoSizeLineSnapsToTheMinimumInTheOtherDimensionOnItsFirstResize() {
    // B_END is 48 px high, below the minimum; dragging its right edge makes it 72 px high.
    await loadSource(getSource());
    const before = await readNodeSize("B_END");
    const box = await getNodeScreenBox("B_END");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 200, y: middleY });
    const after = await readNodeSize("B_END");
    assert.ok(Math.abs(after.width - (before.width + 200)) < 1.5, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.height - getMinimumNodeHeight()) < 1.5, JSON.stringify({ before, after }));
}

async function assertDraggingTheLeftEdgeToTheLeftMakesTheNodeThatMuchWider() {
    await loadSource(getSource());
    const before = await readNodeSize("B_START");
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.left + 2,y: middleY }, { x: box.left + 2 - 60, y: middleY });
    const after = await readNodeSize("B_START");
    assert.ok(Math.abs(after.width - (before.width + 60)) < 1.5, JSON.stringify({ before, after }));
}

async function assertDraggingTheBottomRightCornerChangesBothDimensions() {
    await loadSource(getSource());
    const before = await readNodeSize("Q_CHOICE_A_Y");
    const box = await getNodeScreenBox("Q_CHOICE_A_Y");
    await executeMouseDrag({ x: box.right - 2, y: box.bottom - 2 }, { x: box.right - 2 + 70, y: box.bottom - 2 + 50 });
    const after = await readNodeSize("Q_CHOICE_A_Y");
    assert.ok(Math.abs(after.width - (before.width + 70)) < 1.5, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.height - (before.height + 50)) < 1.5, JSON.stringify({ before, after }));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_dragging_the_right_edge_changes_only_the_width_by_the_mouse_movement", assertDraggingTheRightEdgeChangesOnlyTheWidthByTheMouseMovement);
    test("test_a_block_with_no_size_line_snaps_to_the_minimum_in_the_other_dimension_on_its_first_resize", assertABlockWithNoSizeLineSnapsToTheMinimumInTheOtherDimensionOnItsFirstResize);
    test("test_dragging_the_left_edge_to_the_left_makes_the_node_that_much_wider", assertDraggingTheLeftEdgeToTheLeftMakesTheNodeThatMuchWider);
    test("test_dragging_the_bottom_right_corner_changes_both_dimensions", assertDraggingTheBottomRightCornerChangesBothDimensions);
}

if (import.meta.main) {
    main();
}
