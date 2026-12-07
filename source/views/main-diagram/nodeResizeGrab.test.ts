import { test, mock } from "bun:test";
import assert from "node:assert/strict";

import { createBlockNode, createDecisionNode, FakeDomPoint } from "./nodeResizeGrabTestFakes.ts";
import type { FakeNodeElement } from "./nodeResizeGrabTestFakes.ts";

function listFakeNodeElements(): FakeNodeElement[] {
    return (globalThis as unknown as { fakeNodeElements: FakeNodeElement[] }).fakeNodeElements;
}

function createFakeDomModule() {
    return { diagramBox: { querySelectorAll: listFakeNodeElements } };
}

function getFakeNodeId(nodeEl: { id: string }) {
    return nodeEl.id;
}

function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

async function loadNodeResizeGrabWithNodes(fakeNodeElements: FakeNodeElement[]) {
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    Object.assign(globalThis, { DOMPoint: FakeDomPoint, fakeNodeElements });
    return await import("./nodeResizeGrab.ts");
}

async function findGrabOnOneNode(node: FakeNodeElement, x: number, y: number) {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([node]);
    return nodeResizeGrab.findGrabAt(x, y);
}

async function assertLeftOutlineOfBlockGivesLeftGrab() {
    // Scenario: the mouse is on the left outline of a block, halfway down.
    const grab = await findGrabOnOneNode(createBlockNode(), 101, 125);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.right, false);
    assert.equal(grab.top, false);
    assert.equal(grab.bottom, false);
    assert.equal(grab.isHexagon, false);
}

async function assertTopLeftCornerOfBlockGivesLeftAndTopGrab() {
    // Scenario: the mouse is on the top left corner of a block.
    const grab = await findGrabOnOneNode(createBlockNode(), 98, 103);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.top, true);
}

async function assertMiddleOfBlockGivesNoGrab() {
    // Scenario: the mouse is inside the block, far from every outline.
    const grab = await findGrabOnOneNode(createBlockNode(), 150, 125);
    assert.equal(grab, null);
}

async function assertFarOutsideBlockGivesNoGrab() {
    // Scenario: the mouse is more than the margin away from the block.
    const grab = await findGrabOnOneNode(createBlockNode(), 50, 125);
    assert.equal(grab, null);
}

async function assertFlatTopEdgeOfHexagonGivesTopGrab() {
    // Scenario: the mouse is on the flat top edge of a hexagon decision.
    const grab = await findGrabOnOneNode(createDecisionNode(6), 20, 2);
    assert.ok(grab);
    assert.equal(grab.top, true);
    assert.equal(grab.bottom, false);
    assert.equal(grab.isHexagon, true);
}

async function assertFlatBottomEdgeOfHexagonGivesBottomGrab() {
    // Scenario: the mouse is on the flat bottom edge of a hexagon decision.
    const grab = await findGrabOnOneNode(createDecisionNode(6), 20, 18);
    assert.ok(grab);
    assert.equal(grab.bottom, true);
    assert.equal(grab.top, false);
}

async function assertLeftPointOfHexagonGivesLeftGrab() {
    // Scenario: the mouse is on the left point of a hexagon decision.
    const grab = await findGrabOnOneNode(createDecisionNode(6), 1, 10);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.right, false);
}

async function assertRightPointOfHexagonGivesRightGrab() {
    // Scenario: the mouse is on the right point of a hexagon decision.
    const grab = await findGrabOnOneNode(createDecisionNode(6), 39, 10);
    assert.ok(grab);
    assert.equal(grab.right, true);
    assert.equal(grab.left, false);
}

async function assertMiddleOfHexagonGivesNoGrab() {
    // Scenario: the mouse is in the middle of a hexagon decision.
    const grab = await findGrabOnOneNode(createDecisionNode(6), 20, 10);
    assert.equal(grab, null);
}

async function assertDiamondWithFourPointsGivesNoGrab() {
    // Scenario: a polygon with 4 points is a diamond, so it has no grab place.
    const grab = await findGrabOnOneNode(createDecisionNode(4), 20, 2);
    assert.equal(grab, null);
}

async function assertLeftGrabGivesHorizontalResizeCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
    const grab = { left: true, right: false, top: false, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ew-resize");
}

async function assertTopGrabGivesVerticalResizeCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
    const grab = { left: false, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ns-resize");
}

async function assertTopLeftGrabGivesFallingDiagonalCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
    const grab = { left: true, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nwse-resize");
}

async function assertTopRightGrabGivesRisingDiagonalCursor() {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
    const grab = { left: false, right: true, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nesw-resize");
}

async function assertProbeSizeIsDividedByPixelsPerUnit() {
    // Scenario: the probe measures 200 by 40 px, and 2 px make one unit.
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([]);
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

test("block: a point on the left outline gives a left grab", assertLeftOutlineOfBlockGivesLeftGrab);
test("block: a point on the top left corner gives a left and top grab", assertTopLeftCornerOfBlockGivesLeftAndTopGrab);
test("block: a point in the middle of the block gives no grab", assertMiddleOfBlockGivesNoGrab);
test("block: a point far outside the block gives no grab", assertFarOutsideBlockGivesNoGrab);
test("hexagon: a point on the flat top edge gives a top grab", assertFlatTopEdgeOfHexagonGivesTopGrab);
test("hexagon: a point on the flat bottom edge gives a bottom grab", assertFlatBottomEdgeOfHexagonGivesBottomGrab);
test("hexagon: a point on the left point gives a left grab", assertLeftPointOfHexagonGivesLeftGrab);
test("hexagon: a point on the right point gives a right grab", assertRightPointOfHexagonGivesRightGrab);
test("hexagon: a point in the middle gives no grab", assertMiddleOfHexagonGivesNoGrab);
test("hexagon: a diamond with four points gives no grab", assertDiamondWithFourPointsGivesNoGrab);
test("cursor: a left grab gives the horizontal resize cursor", assertLeftGrabGivesHorizontalResizeCursor);
test("cursor: a top grab gives the vertical resize cursor", assertTopGrabGivesVerticalResizeCursor);
test("cursor: a top left grab gives the falling diagonal cursor", assertTopLeftGrabGivesFallingDiagonalCursor);
test("cursor: a top right grab gives the rising diagonal cursor", assertTopRightGrabGivesRisingDiagonalCursor);
test("minimum text area: the probe size is divided by the pixels per unit", assertProbeSizeIsDividedByPixelsPerUnit);
