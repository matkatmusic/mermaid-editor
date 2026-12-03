import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SOURCE = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';

interface Point {
    x: number;
    y: number;
}

async function selectBlock(id: string) {
    await resetEditorFixture();
    await setEditorSource(SOURCE);
    await selectEditorNode(id);
}

async function readCorner(selector: string): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: rect.left, y: rect.top };
    })())`));
}

// Holds the mouse button down on the button, then releases it outside the button so that no click happens.
async function measureShiftWhileHeldAndAfterRelease(selector: string) {
    const center: Point = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    const atRest = await readCorner(selector);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    const held = await readCorner(selector);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1, y: 1, button: "left", clickCount: 1 });
    const released = await readCorner(selector);
    return {
        held: { x: Math.round(held.x - atRest.x), y: Math.round(held.y - atRest.y) },
        released: { x: Math.round(released.x - atRest.x), y: Math.round(released.y - atRest.y) },
    };
}

const MOVES_AND_RETURNS = { held: { x: 2, y: 2 }, released: { x: 0, y: 0 } };
const STAYS = { held: { x: 0, y: 0 }, released: { x: 0, y: 0 } };

// Disabled: the inspector has no action buttons (task 188).
// test("test_a_held_picture_button_moves_2px_right_and_down", async () => {
//     await selectBlock("B_B");
//     assert.deepEqual(await measureShiftWhileHeldAndAfterRelease('#nodeInspectorActions button[data-action="remove"]'), MOVES_AND_RETURNS);
// });

// Disabled: the press move belongs to the inspector button rows, and Walk back is in the header (task 193).
// test("test_a_held_walk_back_button_moves_2px_right_and_down", async () => {
//     await selectBlock("B_B");
//     assert.deepEqual(await measureShiftWhileHeldAndAfterRelease("#walkBackBtn"), MOVES_AND_RETURNS);
// });

test("test_a_held_align_button_moves_2px_right_and_down", async () => {
    await selectBlock("B_B");
    assert.deepEqual(await measureShiftWhileHeldAndAfterRelease('#nodeAlignRow button[data-alignment="top"]'), MOVES_AND_RETURNS);
});

test("test_a_held_disabled_button_does_not_move", async () => {
    await selectBlock("B_A");
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').disabled"), true);
    assert.deepEqual(await measureShiftWhileHeldAndAfterRelease("#walkBackBtn"), STAYS);
});
