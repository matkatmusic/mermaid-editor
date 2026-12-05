import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";

interface Point {
    x: number;
    y: number;
}

function getBlockSource() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

async function selectBlock(id: string) {
    await resetEditorFixture();
    await setEditorSource(getBlockSource());
    await selectEditorNode(id);
}

async function readCorner(selector: string): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: rect.left, y: rect.top };
    })())`));
}

async function readCenter(selector: string): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
}

async function dispatchMousePress(center: Point) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
}

async function dispatchMouseMoveOutAndRelease() {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1, y: 1, button: "left", clickCount: 1 });
}

function computeShift(corner: Point, atRest: Point): Point {
    return { x: Math.round(corner.x - atRest.x), y: Math.round(corner.y - atRest.y) };
}

// Holds the mouse button down on the button, then releases it outside the button so that no click happens.
async function measureShiftWhileHeldAndAfterRelease(selector: string) {
    const center = await readCenter(selector);
    const atRest = await readCorner(selector);
    await dispatchMousePress(center);
    const held = await readCorner(selector);
    await dispatchMouseMoveOutAndRelease();
    const released = await readCorner(selector);
    return { held: computeShift(held, atRest), released: computeShift(released, atRest) };
}

function getMovesAndReturnsShift() {
    return { held: { x: 2, y: 2 }, released: { x: 0, y: 0 } };
}

function getStaysShift() {
    return { held: { x: 0, y: 0 }, released: { x: 0, y: 0 } };
}

// Disabled: the inspector has no action buttons (task 188).
// test("test_a_held_picture_button_moves_2px_right_and_down", async () => {
//     await selectBlock("B_B");
//     assert.deepEqual(await measureShiftWhileHeldAndAfterRelease('#nodeInspectorActions button[data-action="remove"]'), getMovesAndReturnsShift());
// });

// Disabled: the press move belongs to the inspector button rows, and Walk back is in the header (task 193).
// test("test_a_held_walk_back_button_moves_2px_right_and_down", async () => {
//     await selectBlock("B_B");
//     assert.deepEqual(await measureShiftWhileHeldAndAfterRelease("#walkBackBtn"), getMovesAndReturnsShift());
// });

async function assertHeldAlignButtonMovesAndReturns() {
    await selectBlock("B_B");
    assert.deepEqual(await measureShiftWhileHeldAndAfterRelease('#nodeAlignRow button[data-alignment="top"]'), getMovesAndReturnsShift());
}

async function assertHeldDisabledButtonDoesNotMove() {
    await selectBlock("B_A");
    assert.equal(await executeExpression("document.getElementById('walkBackBtn').disabled"), true);
    assert.deepEqual(await measureShiftWhileHeldAndAfterRelease("#walkBackBtn"), getStaysShift());
}

function registerInspectorButtonPressTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_held_align_button_moves_2px_right_and_down", assertHeldAlignButtonMovesAndReturns);
    test("test_a_held_disabled_button_does_not_move", assertHeldDisabledButtonDoesNotMove);
}

describe("inspector button press", registerInspectorButtonPressTests);
