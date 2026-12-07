import { test } from "node:test";
import assert from "node:assert/strict";
import { isBoxIntersectingBox, type ItemBox } from "./inspectorLayoutHelpers.ts";

function getBaseBox(): ItemBox {
    return { left: 0, right: 10, top: 0, bottom: 10 };
}

function assertBoxesThatOverlapIntersect() {
    // Scenario: two boxes share an area.
    const overlappingBox: ItemBox = { left: 5, right: 15, top: 5, bottom: 15 };
    assert.equal(isBoxIntersectingBox(getBaseBox(), overlappingBox), true);
}

function assertBoxesThatOnlyTouchEdgesDoNotIntersect() {
    // Scenario: the right edge of one box is the left edge of the other.
    const touchingBox: ItemBox = { left: 10, right: 20, top: 0, bottom: 10 };
    assert.equal(isBoxIntersectingBox(getBaseBox(), touchingBox), false);
}

function assertBoxesThatAreApartDoNotIntersect() {
    // Scenario: the second box is below and right of the first box.
    const farBox: ItemBox = { left: 20, right: 30, top: 20, bottom: 30 };
    assert.equal(isBoxIntersectingBox(getBaseBox(), farBox), false);
}

function main(): void {
    test("test_boxes_that_overlap_intersect", assertBoxesThatOverlapIntersect);
    test("test_boxes_that_only_touch_edges_do_not_intersect", assertBoxesThatOnlyTouchEdgesDoNotIntersect);
    test("test_boxes_that_are_apart_do_not_intersect", assertBoxesThatAreApartDoNotIntersect);
}

if (import.meta.main) {
    main();
}
