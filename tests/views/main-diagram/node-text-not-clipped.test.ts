import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { buildSourceWithPropsLines } from "../../../source/model/fileFormat.ts";
import { findTextLineProblems, formatProblemReports, loadSource } from "./nodeTextNotClippedHelpers.ts";
function readPuzzleSource(): string {
    return readFileSync(join(process.cwd(), "tests", "puzzle-solver-rules-v2.fixture.mmd"), "utf8");
}
function buildInlineBlockNodeLines(): string[] {
    const codeLabel = ["Build the range", "#96;rangeStart = file.beacons[i-1]; // newer beacon#96;", "#96;rangeEnd = file.beacons[i]; // older beacon#96;"].join("<br/>");
    const fencedLabel = ["Walk", "#96;#96;#96;", "if (a) {", "  go();", "}", "#96;#96;#96;", "done"].join("<br/>");
    return [
        "flowchart TD",
        `  B_UNSIZED["${codeLabel}"]`,
        `  B_SIZED["${codeLabel}"]`,
        `  B_LEFT["${codeLabel}"]`,
        '  B_SHORT["Yes. Walk from both ends, up to the script run"]',
        `  Q_UNSIZED{{"${codeLabel}"}}`,
        `  Q_SIZED{{"${codeLabel}"}}`,
        `  B_FENCED["${fencedLabel}"]`,
    ];
}
function buildInlineBlockEdgeAndPropsLines(): string[] {
    return [
        "  B_UNSIZED --> B_SIZED --> B_LEFT --> B_SHORT --> Q_UNSIZED --> Q_SIZED --> B_FENCED",
        '%% ==props==: {"blockId":"B_SIZED","width":700,"height":140}',
        '%% ==props==: {"blockId":"B_LEFT","alignment":"center","justification":"left","width":700,"height":140}',
        '%% ==props==: {"blockId":"B_SHORT","width":360,"height":40}',
        '%% ==props==: {"blockId":"Q_SIZED","width":800,"height":160}',
    ];
}
async function assertPuzzleDiagramTextIsInsideBlocksAndDrawn(): Promise<void> {
    await loadSource(buildSourceWithPropsLines(readPuzzleSource()));
    const result = await findTextLineProblems();
    console.log(`MEASURED puzzle diagram: ${result.nodeCount} blocks, ${result.lineCount} text lines, ${result.reports.length} problem lines`);
    assert.ok(result.lineCount > 100, `only ${result.lineCount} lines`);
    assert.equal(result.reports.length, 0, `${result.reports.length} problem lines:\n${formatProblemReports(result.reports)}`);
}
async function assertInlineBlocksTextIsInsideAndDrawn(): Promise<void> {
    const source = [...buildInlineBlockNodeLines(), ...buildInlineBlockEdgeAndPropsLines()].join("\n");
    await loadSource(source);
    const result = await findTextLineProblems();
    console.log(`MEASURED inline blocks: ${result.nodeCount} blocks, ${result.lineCount} text lines, ${result.reports.length} problem lines`);
    assert.equal(result.reports.length, 0, `${result.reports.length} problem lines:\n${formatProblemReports(result.reports)}`);
}
function registerNodeTextNotClippedTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_every_text_line_of_the_puzzle_solver_diagram_is_inside_its_block_and_drawn", assertPuzzleDiagramTextIsInsideBlocksAndDrawn);
    test("test_text_lines_of_unsized_and_sized_rectangles_and_hexagons_with_code_are_inside_and_drawn", assertInlineBlocksTextIsInsideAndDrawn);
}
describe("node text not clipped", registerNodeTextNotClippedTests);
