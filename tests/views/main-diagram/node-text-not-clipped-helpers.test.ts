import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { findTextLineProblems, formatProblemReports, loadSource, type TextLineReport } from "./nodeTextNotClippedHelpers.ts";

function getOneBlockSource(): string {
    return 'flowchart TD\n  B_ONE["one"]';
}

function assertEachReportBecomesOneLine() {
    // Scenario: two reports give two lines; the problems of one report are on one line.
    const text = formatProblemReports([
        { nodeId: "B_ONE", text: "one", problems: ["left", "right"] },
        { nodeId: "B_TWO", text: "two", problems: ["top"] },
    ]);
    assert.equal(text, 'B_ONE "one": left, right\nB_TWO "two": top');
}

function assertOnlyTheFirst12ReportsAreKept() {
    // Scenario: the 13th report is left out.
    const reports: TextLineReport[] = [];
    for (let index = 0; index < 13; index++)
        reports.push({ nodeId: `B_${index}`, text: "x", problems: ["top"] });
    const lines = formatProblemReports(reports).split("\n");
    assert.equal(lines.length, 12);
    assert.equal(lines[11], 'B_11 "x": top');
}

async function assertASmallBlockHasNoProblem() {
    // Scenario: one short block has one text line and no report.
    await loadSource(getOneBlockSource());
    assert.deepEqual(await findTextLineProblems(), { nodeCount: 1, lineCount: 1, reports: [] });
}

async function assertALineOutsideItsShapeIsReported() {
    await loadSource(getOneBlockSource());
    // Step: move the drawn text far to the right of its shape.
    await executeExpression("(() => { const label = document.querySelector('#diagram g.node .nodeLabel'); label.style.position = 'relative'; label.style.left = '500px'; })()");
    const result = await findTextLineProblems();
    assert.equal(result.reports.length, 1);
    let hasRightProblem = false;
    for (const problem of result.reports[0].problems) {
        const isRightProblem = problem.startsWith("right of shape by");
        if (isRightProblem)
            hasRightProblem = true;
    }
    assert.ok(hasRightProblem, formatProblemReports(result.reports));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_problem_report_text_has_one_line_per_report", assertEachReportBecomesOneLine);
    test("test_problem_report_text_keeps_only_the_first_12_reports", assertOnlyTheFirst12ReportsAreKept);
    test("test_text_line_measure_finds_no_problem_in_a_small_block", assertASmallBlockHasNoProblem);
    test("test_text_line_measure_reports_a_line_outside_its_shape", assertALineOutsideItsShapeIsReported);
}

if (import.meta.main) {
    main();
}
