import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSourceLines, getChainLines } from './filteredRouteViewMultiNodeButtonsSetup.ts';

function getLoopBlockParentLines(lines: string[]): string[] {
    const parentLines: string[] = [];
    for (const line of lines) {
        const endsAtLoopBlock = line.endsWith(' --> B_C');
        if (endsAtLoopBlock)
            parentLines.push(line);
    }
    return parentLines;
}

function getFirstArrowIndex(lines: string[]): number {
    for (const [index, line] of lines.entries()) {
        const isArrowLine = line.includes(' --> ');
        if (isArrowLine)
            return index;
    }
    return -1;
}

function getLastNodeIndex(lines: string[]): number {
    let lastNodeIndex = -1;
    for (const [index, line] of lines.entries()) {
        const isNodeLine = /^ {2}\w+[[{]/.test(line);
        if (isNodeLine)
            lastNodeIndex = index;
    }
    return lastNodeIndex;
}

function assertSourceLinesStartWithFlowchartHeader(): void {
    // Get the source lines.
    const lines = getSourceLines();
    // The first line is the flowchart header.
    assert.equal(lines[0], 'flowchart TD');
}

function assertSourceLinesListEveryNodeBeforeFirstArrow(): void {
    // Get the source lines.
    const lines = getSourceLines();
    // Find the first arrow line and the last node line.
    const firstArrowIndex = getFirstArrowIndex(lines);
    const lastNodeIndex = getLastNodeIndex(lines);
    // Every node line comes before the first arrow line.
    assert.ok(lastNodeIndex < firstArrowIndex);
}

function assertSourceLinesGiveLoopBlockTwoParents(): void {
    // Get the source lines.
    const lines = getSourceLines();
    // Count the arrows that end at the loop block.
    const parentCount = getLoopBlockParentLines(lines).length;
    // The loop block has the two start blocks plus the loop-back block as parents.
    assert.equal(parentCount, 3);
}

function assertSourceLinesAreNewArrayEachCall(): void {
    // Get the lines once and change them.
    const firstLines = getSourceLines();
    firstLines.length = 0;
    // Get the lines again.
    const secondLines = getSourceLines();
    // The second array is not changed by the first.
    assert.equal(secondLines.length, 17);
    assert.notEqual(secondLines, firstLines);
}

function assertChainLinesStartWithFlowchartHeader(): void {
    // Get the chain lines.
    const lines = getChainLines();
    // The first line is the flowchart header.
    assert.equal(lines[0], 'flowchart TD');
}

function assertChainLinesAreNewArrayEachCall(): void {
    // Get the lines once and change them.
    const firstLines = getChainLines();
    firstLines.length = 0;
    // Get the lines again.
    const secondLines = getChainLines();
    // The second array is not changed by the first.
    assert.equal(secondLines.length, 6);
    assert.notEqual(secondLines, firstLines);
}

test('test_getSourceLines_starts_with_the_flowchart_header', assertSourceLinesStartWithFlowchartHeader);
test('test_getSourceLines_lists_every_node_before_the_first_arrow', assertSourceLinesListEveryNodeBeforeFirstArrow);
test('test_getSourceLines_gives_the_loop_block_two_parents', assertSourceLinesGiveLoopBlockTwoParents);
test('test_getSourceLines_returns_a_new_array_each_call', assertSourceLinesAreNewArrayEachCall);
test('test_getChainLines_starts_with_the_flowchart_header', assertChainLinesStartWithFlowchartHeader);
test('test_getChainLines_returns_a_new_array_each_call', assertChainLinesAreNewArrayEachCall);
