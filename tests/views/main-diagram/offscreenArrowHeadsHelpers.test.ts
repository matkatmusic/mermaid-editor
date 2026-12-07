import { test } from "node:test";
import assert from "node:assert/strict";
import { findHead,type HeadMeasure, type HeadReport } from "./offscreenArrowHeadsHelpers.ts";

function createHeadMeasure(edgeDataId: string): HeadMeasure {
    const point = { x: 0, y: 0 };
    const rect = { top: 0, bottom: 0, left: 0, right: 0 };
    return { edgeDataId, tip: point, base: point, rect, fill: "" };
}

function assertFindHeadReturnsTheHeadWithTheGivenEdgeId() {
    const report: HeadReport = { visible: { top: 0, bottom: 0, left: 0, right: 0 }, heads: [createHeadMeasure("A"), createHeadMeasure("B")], normalMarkerFill: "" };
    assert.equal(findHead(report, "B")?.edgeDataId, "B");
}

function assertFindHeadReturnsNothingWhenNoHeadHasTheEdgeId() {
    const report: HeadReport = { visible: { top: 0, bottom: 0, left: 0, right: 0 }, heads: [createHeadMeasure("A")], normalMarkerFill: "" };
    assert.equal(findHead(report, "Z"), undefined);
}

function main(): void {
    test("test_findHead_returns_the_head_with_the_given_edge_id", assertFindHeadReturnsTheHeadWithTheGivenEdgeId);
    test("test_findHead_returns_nothing_when_no_head_has_the_edge_id", assertFindHeadReturnsNothingWhenNoHeadHasTheEdgeId);
}

if (import.meta.main) {
    main();
}
