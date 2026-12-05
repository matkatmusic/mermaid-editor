import { test } from "node:test";
import assert from "node:assert/strict";
import { isBoxIntersectingBox, type ItemBox } from "./inspector-layout-helpers.ts";

const BASE_BOX: ItemBox = { left: 0, right: 10, top: 0, bottom: 10 };

test("test_boxes_that_overlap_intersect", () => {
    // Scenario: two boxes share an area.
    const overlappingBox: ItemBox = { left: 5, right: 15, top: 5, bottom: 15 };
    assert.equal(isBoxIntersectingBox(BASE_BOX, overlappingBox), true);
});

test("test_boxes_that_only_touch_edges_do_not_intersect", () => {
    // Scenario: the right edge of one box is the left edge of the other.
    const touchingBox: ItemBox = { left: 10, right: 20, top: 0, bottom: 10 };
    assert.equal(isBoxIntersectingBox(BASE_BOX, touchingBox), false);
});

test("test_boxes_that_are_apart_do_not_intersect", () => {
    // Scenario: the second box is below and right of the first box.
    const farBox: ItemBox = { left: 20, right: 30, top: 20, bottom: 30 };
    assert.equal(isBoxIntersectingBox(BASE_BOX, farBox), false);
});
