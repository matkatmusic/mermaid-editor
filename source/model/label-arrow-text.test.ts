import { test } from "node:test";
import assert from "node:assert/strict";
import { filterToFunctions } from "./function-routing.ts";
import { parseEditorEdgeLine } from "./editor-edge-line.ts";

function getSourceWithArrowInBlockText(): string {
    return [
        "flowchart TD",
        '  B_CALLER["caller(a --> b)"]',
        '  B_CALLEE["callee()"]',
        "  B_CALLER --> B_CALLEE",
    ].join("\n");
}

function assertEditorReadsLabelAndBothEnds(line: string): void {
    assert.deepEqual(parseEditorEdgeLine(line), [{ fromToken: "B_ONE", label: "go", toToken: "B_TWO" }]);
}

function assertArrowInsideBlockTextIsNotAnArrow(): void {
    assert.equal(parseEditorEdgeLine('  B_CALLER["caller(a --> b)"]'), null);
}

function assertArrowLineKeepsItsLabel(): void {
    assert.deepEqual(parseEditorEdgeLine('Q_ASK -- "a --> yes" --> B_END'), [{ fromToken: "Q_ASK", label: "a --> yes", toToken: "B_END" }]);
}

function assertEditorReadsDashLabelLine(): void {
    assertEditorReadsLabelAndBothEnds("B_ONE-- go -->B_TWO");
}

function assertEditorReadsPipeLabelLine(): void {
    assertEditorReadsLabelAndBothEnds("B_ONE -->|go| B_TWO");
}

function assertEditorReadsQuotedPipeLabelLine(): void {
    assertEditorReadsLabelAndBothEnds('B_ONE-->|"go"|B_TWO');
}

function assertFunctionsOnlyViewKeepsBlockWithArrow(): void {
    const source = getSourceWithArrowInBlockText();
    assert.equal(filterToFunctions(source), source);
}

test("test_an_arrow_inside_a_block_text_is_not_an_arrow_of_the_diagram", assertArrowInsideBlockTextIsNotAnArrow);
test("test_an_arrow_line_keeps_its_arrow_label", assertArrowLineKeepsItsLabel);
test("test_the_editor_reads_the_label_and_both_ends_of_the_line_B_ONE-- go -->B_TWO", assertEditorReadsDashLabelLine);
test("test_the_editor_reads_the_label_and_both_ends_of_the_line_B_ONE -->|go| B_TWO", assertEditorReadsPipeLabelLine);
test('test_the_editor_reads_the_label_and_both_ends_of_the_line_B_ONE-->|"go"|B_TWO', assertEditorReadsQuotedPipeLabelLine);
test("test_the_functions_only_view_keeps_a_function_block_whose_text_holds_an_arrow", assertFunctionsOnlyViewKeepsBlockWithArrow);
