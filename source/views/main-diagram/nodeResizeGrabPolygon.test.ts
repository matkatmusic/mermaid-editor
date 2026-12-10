import { test } from "bun:test";
import assert from "node:assert/strict";
import { findHexagonPolygon } from "./nodeResizeGrabPolygon.ts";

function assertDiamondWithFourPointsGivesNoGrab() {
    // Scenario: a polygon with 4 points is a diamond, so it has no grab place.
    const polygon = { points: { numberOfItems: 4 } };
    const nodeEl = { querySelector: () => polygon } as unknown as Element;
    assert.equal(findHexagonPolygon(nodeEl), null);
}

test("hexagon: a diamond with four points gives no grab", assertDiamondWithFourPointsGivesNoGrab);
