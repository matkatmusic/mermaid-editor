import { test } from "node:test";
import assert from "node:assert/strict";
import { replaceBlockTextsWithUnderscores, parseEditorEdgeLine } from "./editor-edge-line.ts";

function assertArrowInsideBlockTextIsMasked() {
    const line = 'B_A["a --> b"]';
    const maskedLine = replaceBlockTextsWithUnderscores(line);
    assert.equal(maskedLine.length, line.length);
    assert.equal(maskedLine.includes("-->"), false);
}
function assertTwoArrowsGiveTwoSegments() {
    assert.deepEqual(parseEditorEdgeLine("A --> B --> C"), [
        { fromToken: "A", label: undefined, toToken: "B" },
        { fromToken: "B", label: undefined, toToken: "C" },
    ]);
}
function assertPipeLabelIsReadAsEdgeLabel() {
    assert.deepEqual(parseEditorEdgeLine("A -->|yes| B"), [{ fromToken: "A", label: "yes", toToken: "B" }]);
}
function assertLineWithNoArrowGivesNull() {
    assert.equal(parseEditorEdgeLine("B_A[\"a\"]"), null);
}

test("test_an_arrow_inside_a_block_text_is_masked_and_the_line_keeps_its_length", assertArrowInsideBlockTextIsMasked);
test("test_a_line_with_two_arrows_gives_two_segments", assertTwoArrowsGiveTwoSegments);
test("test_a_pipe_label_is_read_as_the_edge_label", assertPipeLabelIsReadAsEdgeLabel);
test("test_a_line_with_no_arrow_gives_null", assertLineWithNoArrowGivesNull);
