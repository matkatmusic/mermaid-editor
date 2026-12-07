// No test, because the function starts tmux, claude, a network call or a live model: - resetEditorToSource No test, because the function calls code the script could not trace: - executeButtonClick - setMainViewScrollTop - readSelectedId - measureVerticalOffsetFromPaneCenter
import { test } from "node:test";
import assert from "node:assert/strict";
import { getTallChainSource } from "./selectAfterRemoveSetup.ts";

function assertSourceStartsWithFlowchartHeader(): void {
    // Get the source.
    const source = getTallChainSource();
    // The first line is the flowchart header.
    assert.equal(source.split("\n")[0], "flowchart TD");
}

function assertSourceDeclaresFirstBlock(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // The second line declares block 1.
    assert.equal(lines[1], '  B_1["Block 1"]');
}

function assertSourceDeclaresLastBlock(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // The fifteenth line declares block 14, the last block.
    assert.equal(lines[14], '  B_14["Block 14"]');
}

function assertSourceDeclaresFourteenBlocks(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // Count the lines that declare a block.
    const blockLines: string[] = [];
    for (const line of lines) {
        const declaresBlock = line.includes('["Block ');
        if (declaresBlock)
            blockLines.push(line);
    }
    assert.equal(blockLines.length, 14);
}

function assertSourceHasThirteenEdges(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // Count the lines that hold an edge.
    const edgeLines: string[] = [];
    for (const line of lines) {
        const holdsEdge = line.includes("-->");
        if (holdsEdge)
            edgeLines.push(line);
    }
    assert.equal(edgeLines.length, 13);
}

function assertFirstEdgeJoinsBlockOneToBlockTwo(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // The first edge line is the sixteenth line.
    assert.equal(lines[15], "  B_1 --> B_2");
}

function assertLastEdgeJoinsBlockThirteenToBlockFourteen(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // The last line is the last edge.
    assert.equal(lines[lines.length - 1], "  B_13 --> B_14");
}

function assertSourceHasNoTrailingNewline(): void {
    // Get the source.
    const source = getTallChainSource();
    // The source does not end with a newline.
    assert.equal(source.endsWith("\n"), false);
}

function assertSourceHasTwentyEightLines(): void {
    // Get the source.
    const lines = getTallChainSource().split("\n");
    // One header, 14 blocks, 13 edges.
    assert.equal(lines.length, 28);
}

test("test_getTallChainSource_starts_with_flowchart_header", assertSourceStartsWithFlowchartHeader);
test("test_getTallChainSource_declares_first_block", assertSourceDeclaresFirstBlock);
test("test_getTallChainSource_declares_last_block", assertSourceDeclaresLastBlock);
test("test_getTallChainSource_declares_fourteen_blocks", assertSourceDeclaresFourteenBlocks);
test("test_getTallChainSource_has_thirteen_edges", assertSourceHasThirteenEdges);
test("test_getTallChainSource_first_edge_joins_block_1_to_block_2", assertFirstEdgeJoinsBlockOneToBlockTwo);
test("test_getTallChainSource_last_edge_joins_block_13_to_block_14", assertLastEdgeJoinsBlockThirteenToBlockFourteen);
test("test_getTallChainSource_has_no_trailing_newline", assertSourceHasNoTrailingNewline);
test("test_getTallChainSource_has_twenty_eight_lines", assertSourceHasTwentyEightLines);
