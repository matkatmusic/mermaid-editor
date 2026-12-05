import { test } from "node:test";
import assert from "node:assert/strict";
import { computeExpectedDrawnText, getNodeTextFieldText } from "./block-text.ts";

function assertNodeTextFieldShowsSourceForms(): void {
    // The label holds the source forms of a quote, a backtick and two kinds of line break.
    assert.equal(getNodeTextFieldText("#quot;a#quot;<br/>#96;b\\nc"), '"a"\n`b\nc');
}
function assertDrawnTextLeavesOutFenceLines(): void {
    // Text, a code block, text: only the two fence lines go.
    assert.equal(computeExpectedDrawnText("a<br/>#96;#96;#96;<br/>go();<br/>#96;#96;#96;<br/>b"), "a\ngo();\nb");
}
function assertDrawnTextLeavesOutCodeSpanBackticks(): void {
    assert.equal(computeExpectedDrawnText("Run #96;go()#96; now"), "Run go() now");
}
function assertDrawnTextKeepsSingleBacktick(): void {
    assert.equal(computeExpectedDrawnText("a #96; b"), "a ` b");
}
function assertDrawnTextKeepsBackticksInsideCodeBlock(): void {
    assert.equal(computeExpectedDrawnText("#96;#96;#96;<br/>a = #96;x#96;;<br/>#96;#96;#96;"), "a = `x`;");
}

test("test_the_node_text_field_shows_quotes_backticks_and_line_breaks_of_the_source_label", assertNodeTextFieldShowsSourceForms);
test("test_the_expected_drawn_text_leaves_out_the_fence_lines_of_a_code_block", assertDrawnTextLeavesOutFenceLines);
test("test_the_expected_drawn_text_leaves_out_the_two_backticks_of_a_code_span", assertDrawnTextLeavesOutCodeSpanBackticks);
test("test_the_expected_drawn_text_keeps_a_single_backtick", assertDrawnTextKeepsSingleBacktick);
test("test_the_expected_drawn_text_keeps_the_backticks_inside_a_code_block", assertDrawnTextKeepsBackticksInsideCodeBlock);
