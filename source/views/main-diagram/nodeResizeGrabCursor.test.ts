import { test, mock } from "bun:test";
import assert from "node:assert/strict";

import { createFakeDomModule, createFakeRenderHelpersModule, loadNodeResizeGrabWithNodes } from "./nodeResizeGrabLoader.ts";

async function loadNodeResizeGrabWithFakeModules() {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    return await loadNodeResizeGrabWithNodes([]);
}

async function assertLeftGrabGivesHorizontalResizeCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithFakeModules();
    const grab = { left: true, right: false, top: false, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ew-resize");
}

async function assertTopGrabGivesVerticalResizeCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithFakeModules();
    const grab = { left: false, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ns-resize");
}

async function assertTopLeftGrabGivesFallingDiagonalCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithFakeModules();
    const grab = { left: true, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nwse-resize");
}

async function assertTopRightGrabGivesRisingDiagonalCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithFakeModules();
    const grab = { left: false, right: true, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nesw-resize");
}

async function assertProbeSizeIsDividedByPixelsPerUnit() {
    // Scenario: the probe measures 200 by 40 px, and 2 px make one unit.
    const nodeResizeGrab = await loadNodeResizeGrabWithFakeModules();
    let probeStyle = "";
    const probe = { style: { cssText: "" }, getBoundingClientRect: () => ({ width: 200, height: 40 }), remove: () => {} };
    const label = { appendChild: (appended: { style: { cssText: string } }) => {
        probeStyle = appended.style.cssText;
    } };
    Object.assign(globalThis, { document: { createElement: () => probe } });
    const nodeEl = { querySelector: () => label } as unknown as Element;
    const area = nodeResizeGrab.measureMinimumTextArea(nodeEl, 2);
    assert.deepEqual(area, { width: 100, height: 20 });
    assert.ok(probeStyle.includes("width:25ch"));
}

test("cursor: a left grab gives the horizontal resize cursor", assertLeftGrabGivesHorizontalResizeCursor);
test("cursor: a top grab gives the vertical resize cursor", assertTopGrabGivesVerticalResizeCursor);
test("cursor: a top left grab gives the falling diagonal cursor", assertTopLeftGrabGivesFallingDiagonalCursor);
test("cursor: a top right grab gives the rising diagonal cursor", assertTopRightGrabGivesRisingDiagonalCursor);
test("minimum text area: the probe size is divided by the pixels per unit", assertProbeSizeIsDividedByPixelsPerUnit);
