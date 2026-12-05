import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeLabelLineBreaks, decodeLabelQuotes, encodeLabelLineBreaks, encodeLabelQuotes, trimEditorQuotes } from "./editor-label-text.ts";

function assertTrimEditorQuotesRemovesOuterQuotes() {
    assert.equal(trimEditorQuotes('"Hello"'), "Hello");
}
function assertTypedQuoteIsStoredAsCodeAndReadBack() {
    const stored = encodeLabelQuotes('say "hi"');
    assert.equal(stored, "say #quot;hi#quot;");
    assert.equal(decodeLabelQuotes(stored), 'say "hi"');
}
function assertTypedLineBreakIsStoredAsBreakTag() {
    assert.equal(encodeLabelLineBreaks("a\nb"), "a<br/>b");
}
function assertBackslashNLabelKeepsUsingBackslashN() {
    assert.equal(encodeLabelLineBreaks("a\nb", "x\\ny"), "a\\nb");
}
function assertBreakTagAndBackslashNAreReadBackAsLineBreaks() {
    assert.equal(decodeLabelLineBreaks("a<br/>b\\nc"), "a\nb\nc");
}

test("test_trim_editor_quotes_removes_the_outer_quotes", assertTrimEditorQuotesRemovesOuterQuotes);
test("test_a_typed_quote_is_stored_as_a_code_and_read_back_as_a_quote", assertTypedQuoteIsStoredAsCodeAndReadBack);
test("test_a_typed_line_break_is_stored_as_a_break_tag", assertTypedLineBreakIsStoredAsBreakTag);
test("test_a_label_that_used_backslash_n_keeps_using_backslash_n", assertBackslashNLabelKeepsUsingBackslashN);
test("test_a_break_tag_and_a_backslash_n_are_read_back_as_line_breaks", assertBreakTagAndBackslashNAreReadBackAsLineBreaks);
