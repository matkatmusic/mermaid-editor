import { expect, mock, test } from "bun:test";

function createTestArea() {
    return { left: 0, top: 0, right: 50, bottom: 50 };
}

async function loadGeometryWithFakeDom() {
    const fakeOutputBox = {
        getBoundingClientRect: () => ({ left: 10, top: 20 }),
        clientLeft: 1,
        clientTop: 2,
        clientWidth: 300,
        clientHeight: 200,
    };
    function createFakeDomModule() {
        return { outputBox: fakeOutputBox };
    }
    mock.module("../../app/dom.ts", createFakeDomModule);
    return await import("./offscreenArrowGeometry.ts");
}

function createHorizontalPath(startX: number) {
    // The point at a length sits at x = startX + length, y = 0.
    return {
        getPointAtLength: (length: number) => ({ matrixTransform: () => ({ x: startX + length, y: 0 }) }),
    } as unknown as SVGPathElement;
}

async function assertGetVisibleAreaInsetsTheOutputBoxContentArea() {
    // Scenario: the output box has a border and an inset of 5.
    const geometry = await loadGeometryWithFakeDom();
    // get the visible area with inset 5.
    const area = geometry.getVisibleArea(5);
    // the area starts after the border and inset, and shrinks by the inset on both sides.
    expect(area).toEqual({ left: 16, top: 27, right: 16 + 290, bottom: 27 + 190 });
}

async function assertIsPointInAreaIsTrueOnlyInsideTheArea() {
    // Scenario: an area from 0,0 to 50,50.
    const geometry = await loadGeometryWithFakeDom();
    // a point inside is in the area; a point right of the area is not.
    expect(geometry.isPointInArea({ x: 25, y: 25 } as DOMPoint, createTestArea())).toBe(true);
    expect(geometry.isPointInArea({ x: 51, y: 25 } as DOMPoint, createTestArea())).toBe(false);
}

async function assertDoesRectOverlapAreaIsTrueOnlyWhenTheRectTouchesTheArea() {
    // Scenario: an area from 0,0 to 50,50.
    const geometry = await loadGeometryWithFakeDom();
    // a rect that crosses the right edge overlaps; a rect fully below does not.
    expect(geometry.isRectOverlappingArea({ left: 40, right: 80, top: 10, bottom: 20 } as DOMRect, createTestArea())).toBe(true);
    expect(geometry.isRectOverlappingArea({ left: 10, right: 20, top: 60, bottom: 70 } as DOMRect, createTestArea())).toBe(false);
}

async function assertFindLastVisibleLengthFindsTheEdgeCrossing() {
    // Scenario: a line from x=0 to x=100 and an area that ends at x=50.
    const geometry = await loadGeometryWithFakeDom();
    // find the last visible length.
    const length = geometry.findLastVisibleLength(createHorizontalPath(0), 100, {} as DOMMatrix, createTestArea());
    // the length is within 0.01 of the edge at 50.
    expect(length).toBeGreaterThan(49.99);
    expect(length).toBeLessThanOrEqual(50);
}

async function assertFindLastVisibleLengthIsNullWhenTheLineIsOutside() {
    // Scenario: a line from x=200 to x=300 is fully right of the area.
    const geometry = await loadGeometryWithFakeDom();
    // find the last visible length.
    const length = geometry.findLastVisibleLength(createHorizontalPath(200), 100, {} as DOMMatrix, createTestArea());
    // no point is inside, so the result is null.
    expect(length).toBeNull();
}

test("getVisibleArea insets the output box content area", assertGetVisibleAreaInsetsTheOutputBoxContentArea);
test("isPointInArea is true only inside the area", assertIsPointInAreaIsTrueOnlyInsideTheArea);
test("isRectOverlappingArea is true only when the rect touches the area", assertDoesRectOverlapAreaIsTrueOnlyWhenTheRectTouchesTheArea);
test("findLastVisibleLength finds the edge crossing", assertFindLastVisibleLengthFindsTheEdgeCrossing);
test("findLastVisibleLength is null when the line is outside", assertFindLastVisibleLengthIsNullWhenTheLineIsOutside);
