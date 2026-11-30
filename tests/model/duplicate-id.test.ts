import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";

test("test_a_block_id_declared_two_times_is_reported_with_both_lines", () => {
    const source = 'flowchart TD\n\n  B_ONE["first"]\n  B_ONE["second"]';
    assert.deepEqual(parseEditorGraph(source).problems, ['Line 4: id "B_ONE" is declared two times, first on line 3.']);
});

test("test_the_questions_diagram_reports_its_second_declaration", () => {
    const source = readFileSync(join(process.cwd(), "..", "diagrams", "questions.mmd"), "utf8");
    assert.ok(parseEditorGraph(source).problems.includes('Line 4: id "B_" is declared two times, first on line 3.'));
});

test("test_a_subgraph_id_declared_two_times_is_reported_with_both_lines", () => {
    const source = 'flowchart TD\n  subgraph S_GROUP\n    B_ONE["one"]\n  end\n  subgraph S_GROUP [Other]\n    B_TWO["two"]\n  end';
    assert.deepEqual(parseEditorGraph(source).problems, ['Line 5: id "S_GROUP" is declared two times, first on line 2.']);
});

test("test_different_ids_report_no_problem", () => {
    const source = 'flowchart TD\n  subgraph S_ONE\n    B_ONE["one"]\n  end\n  subgraph S_TWO\n    B_TWO["two"]\n  end';
    assert.deepEqual(parseEditorGraph(source).problems, []);
});
