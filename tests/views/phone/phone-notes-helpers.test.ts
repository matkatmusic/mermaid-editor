import { test } from "node:test";
import assert from "node:assert/strict";
import { getDiagramAndWalkExpression, getNotesDiagramText } from "./phone-notes-helpers.ts";

function assertNotesDiagramIsFlowchartWithNoteOnBlockA() {
    // Scenario: the fixture text starts as a flowchart and holds a note for B_A.
    const diagramText = getNotesDiagramText();
    assert.match(diagramText, /^flowchart TD\n/);
    assert.match(diagramText, /"blockId":"B_A","note":/);
}

function assertExpressionReadsCodeHistoryAndPath() {
    // Scenario: the expression names the three values a view change must not touch.
    const expression = getDiagramAndWalkExpression();
    assert.match(expression, /codeBox\.value/);
    assert.match(expression, /editorHistory\.length/);
    assert.match(expression, /phonePath/);
}

test("test_notes_diagram_text_is_a_flowchart_with_a_note_on_block_b_a", assertNotesDiagramIsFlowchartWithNoteOnBlockA);

test("test_diagram_and_walk_expression_reads_code_history_and_path", assertExpressionReadsCodeHistoryAndPath);
