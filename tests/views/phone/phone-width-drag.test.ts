import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

interface Measured { windowWidth: number; phoneWidth: number; phoneRight: number; frameWidth: number; workspaceRight: number; handleX: number; handleY: number; handleCursor: string; isDrawerClosed: boolean }

function getMeasureExpression(): string {
    return `JSON.stringify((() => {
        const phone = document.getElementById('phoneWorkspace').getBoundingClientRect();
        const handle = document.getElementById('phoneResizeHandle');
        const handleRect = handle.getBoundingClientRect();
        return {
            windowWidth: window.innerWidth, phoneWidth: phone.width, phoneRight: phone.right,
            frameWidth: document.getElementById('phoneOutput').getBoundingClientRect().width,
            workspaceRight: document.getElementById('workspace').getBoundingClientRect().right,
            handleX: handleRect.left + handleRect.width / 2, handleY: handleRect.top + handleRect.height / 2,
            handleCursor: getComputedStyle(handle).cursor,
            isDrawerClosed: document.getElementById('drawer').classList.contains('closed'),
        };
    })())`;
}

async function measure(): Promise<Measured> {
    await waitForTwoFrames();
    const measuredJson = await executeExpression<string>(getMeasureExpression());
    return JSON.parse(measuredJson) as Measured;
}

async function setWindowSize(width: number, height: number) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
}

async function dispatchPhoneEdgeDrag(deltaX: number) {
    const { handleX: x, handleY: y } = await measure();
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    const stepCount = 5;
    for (let step = 1; step <= stepCount; step++)
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + (deltaX * step) / stepCount, y, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x + deltaX, y, button: "left", buttons: 0, clickCount: 1 });
}

function assertNear(actual: number, expected: number) {
    assert.ok(Math.abs(actual - expected) <= 1, `${actual} is not ${expected}`);
}

function registerNoDragLimitTest(windowName: string, width: number, height: number, share: number) {
    async function assertNoDragPhoneWidthStaysInLimits() {
        await setWindowSize(width, height);
        const measured = await measure();
        assertNear(measured.phoneWidth, width * share);
        await setWindowSize(1500, 1000);
    }
    test(`test_with_no_drag_the_phone_view_in_a_${windowName}_window_stays_in_its_limits`, assertNoDragPhoneWidthStaysInLimits);
}

async function assertEdgeHasColumnResizeCursor() {
    const measured = await measure();
    assert.equal(measured.handleCursor, "col-resize");
}

async function assertDragToTheLeftMakesPhoneViewWider() {
    const before = await measure();
    await dispatchPhoneEdgeDrag(-60);
    const after = await measure();
    assertNear(after.phoneWidth, before.phoneWidth + 60);
    assertNear(after.frameWidth, before.frameWidth + 60);
    assertNear(after.workspaceRight, after.phoneRight - after.phoneWidth);
}

async function assertMouseMoveAfterReleaseChangesNothing() {
    await dispatchPhoneEdgeDrag(-10);
    const before = await measure();
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 100, y: before.handleY });
    const after = await measure();
    assert.equal(after.phoneWidth, before.phoneWidth);
}

function registerFarDragTest(drawerName: string, limitName: string, share: number) {
    async function assertFarDragStopsAtLimit() {
        if (drawerName === "open")
            await openEditorDrawer();
        const beforeDrag = await measure();
        assert.equal(beforeDrag.isDrawerClosed, drawerName === "closed");
        await dispatchPhoneEdgeDrag(limitName === "largest" ? -3000 : 3000);
        const after = await measure();
        assertNear(after.phoneWidth, after.windowWidth * share);
        assert.ok(after.frameWidth <= after.phoneWidth, JSON.stringify(after));
    }
    test(`test_a_far_drag_stops_at_the_${limitName}_width_with_the_drawer_${drawerName}`, assertFarDragStopsAtLimit);
}

async function assertSmallerWindowLimitsDraggedWidthAgain() {
    await dispatchPhoneEdgeDrag(-3000);
    await setWindowSize(1000, 1000);
    const measured = await measure();
    assertNear(measured.phoneWidth, 400);
    await setWindowSize(1500, 1000);
}

function main() {
    registerBrowserHooks(import.meta.url);
    // These tests run before the first drag, so the page has no chosen width.
    for (const [windowName, width, height, share] of [["short", 1500, 600, 0.25], ["narrow", 900, 1000, 0.4]] as const)
        registerNoDragLimitTest(windowName, width, height, share);
    test("test_the_left_edge_of_the_phone_view_has_a_column_resize_cursor", assertEdgeHasColumnResizeCursor);
    test("test_a_drag_of_the_edge_to_the_left_makes_the_phone_view_wider", assertDragToTheLeftMakesPhoneViewWider);
    test("test_a_mouse_move_after_the_release_changes_nothing", assertMouseMoveAfterReleaseChangesNothing);
    for (const drawerName of ["closed", "open"]) {
        for (const [limitName, share] of [["largest", 0.4], ["smallest", 0.25]] as const)
            registerFarDragTest(drawerName, limitName, share);
    }
    test("test_a_smaller_window_limits_the_dragged_width_again", assertSmallerWindowLimitsDraggedWidthAgain);
}

if (import.meta.main) {
    main();
}
