import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSource,executeMouseDrag, getNodeScreenBox, loadSource, dispatchMousePressAndMove, readNodeSize, readSizeLine, dispatchMouseRelease } from "./nodeResizeHelpers.ts";

type OutlineRect = { left: number; width: number } | null;

async function readOutlineRect(): Promise<OutlineRect> {
    // const outline = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const outline = document.getElementById('nodeResizeOutline');
        if (!outline) return null;
        const rect = outline.getBoundingClientRect();
        return { left: rect.left, width: rect.width };
    })())`));
}

async function assertLiveOutlineFollowsMouseAndGoesAwayOnRelease() {
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await dispatchMousePressAndMove({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 90, y: middleY });
    const outline = await readOutlineRect();
    assert.ok(outline, "the outline exists during the drag");
    assert.ok(Math.abs(outline.left - box.left) < 1.5, JSON.stringify({ outline, box }));
    assert.ok(Math.abs(outline.width - (box.right - box.left + 90)) < 1.5, JSON.stringify({ outline, box }));
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":300,"height":100}', "nothing is written while the mouse moves");
    await dispatchMouseRelease(box.right - 2 + 90, middleY);
    assert.equal(await executeExpression("document.getElementById('nodeResizeOutline')"), null);
}

async function assertOneDragIsOneHistoryEntryAndUndoRestoresOldSize() {
    await loadSource(getSource());
    const before = await readNodeSize("B_START");
    const box = await getNodeScreenBox("B_START");
    const middleY = (box.top + box.bottom) / 2;
    await executeMouseDrag({ x: box.right - 2, y: middleY }, { x: box.right - 2 + 80, y: middleY });
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":380,"height":100}');
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    // await waitMilliseconds(500);
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":300,"height":100}');
    const restored = await readNodeSize("B_START");
    assert.ok(Math.abs(restored.width - before.width) < 1.5, JSON.stringify({ before, restored }));
}

function registerNodeResizeHistoryTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_live_outline_follows_the_mouse_during_the_drag_and_goes_away_on_release", assertLiveOutlineFollowsMouseAndGoesAwayOnRelease);
    test("test_one_drag_is_one_history_entry_and_undo_restores_the_old_size", assertOneDragIsOneHistoryEntryAndUndoRestoresOldSize);
}

describe("node resize history", registerNodeResizeHistoryTests);
