/* eslint-disable check-file/filename-naming-convention -- the filename matches the check-diagram.ts it tests */
import { test } from "node:test";
import assert from "node:assert/strict";
import { executeCheckDiagramOnSource } from "./check-diagram-test-helpers.ts";

function assertPrintsOkAndExits0ForACompliantFile(): void {
    const { file, status, stdout } = executeCheckDiagramOnSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B\n');
    assert.equal(status, 0);
    assert.equal(stdout.trim(), `OK ${file}`);
}

function assertNamesTheLineOfADefinitionThatSpansMoreThanOneLine(): void {
    const { status, stdout } = executeCheckDiagramOnSource('flowchart TD\n  B_A["a"]\n  B_LONG["first\nsecond"]\n  B_A --> B_LONG\n');
    assert.equal(status, 1);
    assert.ok(stdout.includes('Line 3: the definition of "B_LONG" must start and end on one line. Its text has a line break.'));
    assert.ok(!stdout.includes("standalone line"));
}

function assertListsEditorAndMermaidProblemsAndExits1(): void {
    const { status, stdout } = executeCheckDiagramOnSource('flowchart TD\n  X_Bad["Bad"]\n  B_A --> --> B_B\n');
    assert.equal(status, 1);
    assert.ok(stdout.includes('Line 2: id "X_Bad" has a non-compliant prefix'));
    assert.ok(stdout.includes("Mermaid:"));
    assert.ok(!stdout.startsWith("OK"));
}

function assertAcceptsABlockWithAnEmptyText(): void {
    const { status, stdout } = executeCheckDiagramOnSource('flowchart TD\n  B_A[""]\n  B_B["B"]\n  B_A --> B_B\n');
    assert.equal(status, 0, stdout);
}

function assertNamesTheLineOfABrokenPropsLine(): void {
    const { status, stderr } = executeCheckDiagramOnSource('flowchart TD\n  %% ==props==: {"blockId":"B_A",}\n  B_A["a"]\n');
    assert.equal(status, 1);
    assert.ok(stderr.includes("Line 2: JSON"), stderr);
}

test("test_check_diagram_prints_ok_and_exits_0_for_a_compliant_file", assertPrintsOkAndExits0ForACompliantFile);

test("test_check_diagram_names_the_line_of_a_definition_that_spans_more_than_one_line", assertNamesTheLineOfADefinitionThatSpansMoreThanOneLine);

test("test_check_diagram_lists_editor_and_mermaid_problems_and_exits_1", assertListsEditorAndMermaidProblemsAndExits1);

test("test_check_diagram_accepts_a_block_with_an_empty_text", assertAcceptsABlockWithAnEmptyText);

test("test_check_diagram_names_the_line_of_a_broken_props_line", assertNamesTheLineOfABrokenPropsLine);

// The editor allows one arrow out of a block, so the arrows make one chain.
function buildArrowChainSource(arrowCount: number): string {
    const boxLines = ["flowchart TD", '  B_N0["n"]'];
    const arrowLines: string[] = [];
    for (let number = 1; number <= arrowCount; number += 1) {
        boxLines.push(`  B_N${number}["n"]`);
        arrowLines.push(`  B_N${number - 1} --> B_N${number}`);
    }
    return [...boxLines, ...arrowLines].join("\n");
}

function assertAcceptsMoreArrowsThanTheMermaidDefault(): void {
    const { file, stdout } = executeCheckDiagramOnSource(buildArrowChainSource(520));
    assert.equal(stdout.trim(), `OK ${file}`);
}

test("test_check_diagram_accepts_more_arrows_than_the_mermaid_default", assertAcceptsMoreArrowsThanTheMermaidDefault);
