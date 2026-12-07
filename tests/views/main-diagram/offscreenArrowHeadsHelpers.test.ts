import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChainSource, findHead, type HeadMeasure, type HeadReport } from "./offscreenArrowHeadsHelpers.ts";

function createHeadMeasure(edgeDataId: string): HeadMeasure {
    const point = { x: 0, y: 0 };
    const rect = { top: 0, bottom: 0, left: 0, right: 0 };
    return { edgeDataId, tip: point, base: point, rect, fill: "" };
}

function assertChainSourceLinksTheBlocksInARowAndTheLastBlockBackToTheFirst() {
    const lines = buildChainSource(3).split("\n");
    assert.equal(lines[0], "flowchart TD");
    assert.ok(lines.includes("  B_N0 --> B_N1 --> B_N2"));
    assert.ok(lines.includes("  B_N2 --> B_N0"));
}

function assertChainSourceGivesEveryBlockASizeLine() {
    const lines = buildChainSource(3).split("\n");
    for (const id of ["B_N0", "B_N1", "B_N2"]) {
        assert.ok(lines.includes(`%% ==props==: {"blockId":"${id}","width":160,"height":72}`), id);
    }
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
    test("test_buildChainSource_links_the_blocks_in_a_row_and_the_last_block_back_to_the_first", assertChainSourceLinksTheBlocksInARowAndTheLastBlockBackToTheFirst);
    test("test_buildChainSource_gives_every_block_a_size_line", assertChainSourceGivesEveryBlockASizeLine);
    test("test_findHead_returns_the_head_with_the_given_edge_id", assertFindHeadReturnsTheHeadWithTheGivenEdgeId);
    test("test_findHead_returns_nothing_when_no_head_has_the_edge_id", assertFindHeadReturnsNothingWhenNoHeadHasTheEdgeId);
}

if (import.meta.main) {
    main();
}
