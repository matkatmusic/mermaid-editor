// No test, because the function starts tmux, claude, a network call or a live model: - loadSource No test, because the function calls code the script could not trace: - findClickPoint - dispatchDoubleClickWithMouse - readSourceLines
import { test } from "node:test";
import assert from "node:assert/strict";
import { getSourceText, containsLineIncluding } from "./nodeSizeResetDoubleClickSetup.ts";

function assertSourceTextStartsWithFlowchartHeader(): void {
    // Get the source text.
    const sourceText = getSourceText();
    // The first line is the flowchart header.
    assert.equal(sourceText.split("\n")[0], "flowchart TD");
}

function assertSourceTextHasEightLines(): void {
    // Get the source text.
    const sourceText = getSourceText();
    // The text has eight lines.
    assert.equal(sourceText.split("\n").length, 8);
}

function assertSourceTextHasNoTrailingNewline(): void {
    // Get the source text.
    const sourceText = getSourceText();
    // The last character is not a newline.
    assert.equal(sourceText.endsWith("\n"), false);
}

function assertSourceTextDeclaresShortBlock(): void {
    // Get the source text.
    const sourceText = getSourceText();
    // The text declares the B_ONE block.
    assert.ok(sourceText.split("\n").includes('  B_ONE["Short"]'));
}

function assertSourceTextConnectsQuestionToBothChoices(): void {
    // Get the source text.
    const sourceText = getSourceText();
    const lines = sourceText.split("\n");
    // Both choice arrows leave the question.
    assert.ok(lines.includes("  Q_ONE --> Q_CHOICE_ONE_Y"));
    assert.ok(lines.includes("  Q_ONE --> Q_CHOICE_ONE_N"));
}

function assertSourceTextIsSameEachCall(): void {
    // Get the source text twice.
    const firstText = getSourceText();
    const secondText = getSourceText();
    // Both texts are equal.
    assert.equal(firstText, secondText);
}

function assertFindsTextInsideALine(): void {
    // Search lines for a piece of one line.
    const found = containsLineIncluding(["alpha beta", "gamma"], "beta");
    // The result is true.
    assert.equal(found, true);
}

function assertReturnsFalseWhenNoLineHasText(): void {
    // Search lines for text that no line has.
    const found = containsLineIncluding(["alpha", "gamma"], "beta");
    // The result is false.
    assert.equal(found, false);
}

function assertReturnsFalseForEmptyLines(): void {
    // Search an empty list of lines.
    const found = containsLineIncluding([], "beta");
    // The result is false.
    assert.equal(found, false);
}

function assertMatchesEmptyTextOnAnyLine(): void {
    // Search one line for empty text.
    const found = containsLineIncluding(["alpha"], "");
    // Every line includes empty text, so the result is true.
    assert.equal(found, true);
}

function assertReturnsFalseForEmptyTextInEmptyLines(): void {
    // Search an empty list for empty text.
    const found = containsLineIncluding([], "");
    // No line exists, so the result is false.
    assert.equal(found, false);
}

function assertFindsMatchInLastLine(): void {
    // Search lines where only the last line has the text.
    const found = containsLineIncluding(["alpha", "gamma", "delta beta"], "beta");
    // The result is true.
    assert.equal(found, true);
}

function assertMatchIsCaseSensitive(): void {
    // Search with text that differs only by case.
    const found = containsLineIncluding(["alpha BETA"], "beta");
    // The result is false.
    assert.equal(found, false);
}

function assertDoesNotMatchTextSplitAcrossLines(): void {
    // Search lines where the text spans two lines.
    const found = containsLineIncluding(["alpha be", "ta gamma"], "beta");
    // The result is false.
    assert.equal(found, false);
}

test("test_getSourceText_starts_with_flowchart_header", assertSourceTextStartsWithFlowchartHeader);
test("test_getSourceText_has_eight_lines", assertSourceTextHasEightLines);
test("test_getSourceText_has_no_trailing_newline", assertSourceTextHasNoTrailingNewline);
test("test_getSourceText_declares_short_block", assertSourceTextDeclaresShortBlock);
test("test_getSourceText_connects_question_to_both_choices", assertSourceTextConnectsQuestionToBothChoices);
test("test_getSourceText_returns_same_text_each_call", assertSourceTextIsSameEachCall);
test("test_containsLineIncluding_finds_text_inside_a_line", assertFindsTextInsideALine);
test("test_containsLineIncluding_returns_false_when_no_line_has_text", assertReturnsFalseWhenNoLineHasText);
test("test_containsLineIncluding_returns_false_for_empty_lines", assertReturnsFalseForEmptyLines);
test("test_containsLineIncluding_matches_empty_text_on_any_line", assertMatchesEmptyTextOnAnyLine);
test("test_containsLineIncluding_returns_false_for_empty_text_in_empty_lines", assertReturnsFalseForEmptyTextInEmptyLines);
test("test_containsLineIncluding_finds_match_in_last_line", assertFindsMatchInLastLine);
test("test_containsLineIncluding_is_case_sensitive", assertMatchIsCaseSensitive);
test("test_containsLineIncluding_does_not_match_text_split_across_lines", assertDoesNotMatchTextSplitAcrossLines);
