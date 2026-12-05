import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeNodeElement { id: string; querySelector: (selector: string) => object | null }

const fakeNodeElements: FakeNodeElement[] = [];

mock.module("../../app/dom.ts", () => ({ diagramBox: { querySelectorAll: () => fakeNodeElements } }));
mock.module("./render-helpers.ts", () => ({ getNodeId: (nodeEl: { id: string }) => nodeEl.id }));

class FakeDomPoint {
    x: number;
    y: number;
    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
    matrixTransform() {
        return this;
    }
}

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.DOMPoint = FakeDomPoint;

const nodeResizeGrab = await import("./node-resize-grab.ts");

function createBlockNode(): FakeNodeElement {
    const rectangle = { getBoundingClientRect: () => ({ left: 100, right: 200, top: 100, bottom: 150 }) };
    return { id: "B_ONE", querySelector: (selector) => (selector === "rect" ? rectangle : null) };
}

function createDecisionNode(pointCount: number): FakeNodeElement {
    const allPoints = [{ x: 10, y: 0 }, { x: 30, y: 0 }, { x: 40, y: 10 }, { x: 30, y: 20 }, { x: 10, y: 20 }, { x: 0, y: 10 }];
    const points = Object.assign(allPoints.slice(0, pointCount), { numberOfItems: pointCount });
    const polygon = { points, getScreenCTM: () => ({}) };
    return { id: "Q_ONE", querySelector: (selector) => (selector === "polygon" ? polygon : null) };
}

function findGrabOnOneNode(node: FakeNodeElement, x: number, y: number) {
    fakeNodeElements.length = 0;
    fakeNodeElements.push(node);
    return nodeResizeGrab.findGrabAt(x, y);
}

test("block: a point on the left outline gives a left grab", () => {
    // Scenario: the mouse is on the left outline of a block, halfway down.
    const grab = findGrabOnOneNode(createBlockNode(), 101, 125);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.right, false);
    assert.equal(grab.top, false);
    assert.equal(grab.bottom, false);
    assert.equal(grab.isHexagon, false);
});

test("block: a point on the top left corner gives a left and top grab", () => {
    // Scenario: the mouse is on the top left corner of a block.
    const grab = findGrabOnOneNode(createBlockNode(), 98, 103);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.top, true);
});

test("block: a point in the middle of the block gives no grab", () => {
    // Scenario: the mouse is inside the block, far from every outline.
    const grab = findGrabOnOneNode(createBlockNode(), 150, 125);
    assert.equal(grab, null);
});

test("block: a point far outside the block gives no grab", () => {
    // Scenario: the mouse is more than the margin away from the block.
    const grab = findGrabOnOneNode(createBlockNode(), 50, 125);
    assert.equal(grab, null);
});

test("hexagon: a point on the flat top edge gives a top grab", () => {
    // Scenario: the mouse is on the flat top edge of a hexagon decision.
    const grab = findGrabOnOneNode(createDecisionNode(6), 20, 2);
    assert.ok(grab);
    assert.equal(grab.top, true);
    assert.equal(grab.bottom, false);
    assert.equal(grab.isHexagon, true);
});

test("hexagon: a point on the flat bottom edge gives a bottom grab", () => {
    // Scenario: the mouse is on the flat bottom edge of a hexagon decision.
    const grab = findGrabOnOneNode(createDecisionNode(6), 20, 18);
    assert.ok(grab);
    assert.equal(grab.bottom, true);
    assert.equal(grab.top, false);
});

test("hexagon: a point on the left point gives a left grab", () => {
    // Scenario: the mouse is on the left point of a hexagon decision.
    const grab = findGrabOnOneNode(createDecisionNode(6), 1, 10);
    assert.ok(grab);
    assert.equal(grab.left, true);
    assert.equal(grab.right, false);
});

test("hexagon: a point on the right point gives a right grab", () => {
    // Scenario: the mouse is on the right point of a hexagon decision.
    const grab = findGrabOnOneNode(createDecisionNode(6), 39, 10);
    assert.ok(grab);
    assert.equal(grab.right, true);
    assert.equal(grab.left, false);
});

test("hexagon: a point in the middle gives no grab", () => {
    // Scenario: the mouse is in the middle of a hexagon decision.
    const grab = findGrabOnOneNode(createDecisionNode(6), 20, 10);
    assert.equal(grab, null);
});

test("hexagon: a diamond with four points gives no grab", () => {
    // Scenario: a polygon with 4 points is a diamond, so it has no grab place.
    const grab = findGrabOnOneNode(createDecisionNode(4), 20, 2);
    assert.equal(grab, null);
});

test("cursor: a left grab gives the horizontal resize cursor", () => {
    const grab = { left: true, right: false, top: false, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ew-resize");
});

test("cursor: a top grab gives the vertical resize cursor", () => {
    const grab = { left: false, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "ns-resize");
});

test("cursor: a top left grab gives the falling diagonal cursor", () => {
    const grab = { left: true, right: false, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nwse-resize");
});

test("cursor: a top right grab gives the rising diagonal cursor", () => {
    const grab = { left: false, right: true, top: true, bottom: false } as Parameters<typeof nodeResizeGrab.getResizeCursor>[0];
    assert.equal(nodeResizeGrab.getResizeCursor(grab), "nesw-resize");
});

test("minimum text area: the probe size is divided by the pixels per unit", () => {
    // Scenario: the probe measures 200 by 40 px, and 2 px make one unit.
    let probeStyle = "";
    const probe = { style: { cssText: "" }, getBoundingClientRect: () => ({ width: 200, height: 40 }), remove: () => {} };
    const label = { appendChild: (appended: { style: { cssText: string } }) => {
        probeStyle = appended.style.cssText;
    } };
    globalScope.document = { createElement: () => probe };
    const nodeEl = { querySelector: () => label } as unknown as Element;
    const area = nodeResizeGrab.measureMinimumTextArea(nodeEl, 2);
    assert.deepEqual(area, { width: 100, height: 20 });
    assert.ok(probeStyle.includes("width:25ch"));
});
