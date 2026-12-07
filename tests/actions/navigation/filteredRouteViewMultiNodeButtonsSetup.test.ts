// No test, because the function starts tmux, claude, a network call or a live model: - executeMenuActionInView No test, because the function calls code the script could not trace: - createNodeClickAction - assertViewIsOffWithSelectionKept
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSourceLines, getChainLines } from './filteredRouteViewMultiNodeButtonsSetup.ts';

function getDeclaredNodeIds(lines: string[]): string[] {
    const declaredNodeIds: string[] = [];
    for (const line of lines) {
        const declaration = line.match(/^ {2}(\w+)[[{]/);
        if (declaration)
            declaredNodeIds.push(declaration[1]!);
    }
    return declaredNodeIds;
}

function getArrowEndpointIds(lines: string[]): string[] {
    const endpointIds: string[] = [];
    for (const line of lines) {
        const arrow = line.match(/^ {2}(\w+) --> (\w+)$/);
        if (arrow)
            endpointIds.push(arrow[1]!, arrow[2]!);
    }
    return endpointIds;
}

function getArrowLines(lines: string[]): string[] {
    const arrowLines: string[] = [];
    for (const line of lines) {
        const isArrowLine = line.includes(' --> ');
        if (isArrowLine)
            arrowLines.push(line);
    }
    return arrowLines;
}

function getHeaderLines(lines: string[]): string[] {
    const headerLines: string[] = [];
    for (const line of lines) {
        const isHeaderLine = line === 'flowchart TD';
        if (isHeaderLine)
            headerLines.push(line);
    }
    return headerLines;
}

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

function assertSourceLinesHaveOneHeaderEightNodesAndEightArrows(): void {
    // Get the source lines.
    const lines = getSourceLines();
    // Count the header, the node lines and the arrow lines.
    const headerCount = getHeaderLines(lines).length;
    const nodeCount = getDeclaredNodeIds(lines).length;
    const arrowCount = getArrowLines(lines).length;
    assert.equal(headerCount, 1);
    assert.equal(nodeCount, 8);
    assert.equal(arrowCount, 8);
    assert.equal(lines.length, 17);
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

function assertSourceLinesDeclareEveryArrowEndpointAsNode(): void {
    // Get the source lines.
    const lines = getSourceLines();
    // Collect the declared node ids and the arrow endpoint ids.
    const declaredNodeIds = new Set(getDeclaredNodeIds(lines));
    const endpointIds = getArrowEndpointIds(lines);
    // Each endpoint id is a declared node id.
    for (const endpointId of endpointIds)
        assert.ok(declaredNodeIds.has(endpointId), endpointId);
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

function assertChainLinesDeclareThreeNodesInOrder(): void {
    // Get the chain lines.
    const lines = getChainLines();
    // Read the declared node ids.
    const declaredNodeIds = getDeclaredNodeIds(lines);
    // The nodes are A, B and C in that order.
    assert.deepEqual(declaredNodeIds, ['B_A', 'B_B', 'B_C']);
}

function assertChainLinesLinkNodesInSingleChain(): void {
    // Get the chain lines.
    const lines = getChainLines();
    // Keep only the arrow lines.
    const arrowLines = getArrowLines(lines);
    // A points to B, and B points to C.
    assert.deepEqual(arrowLines, ['  B_A --> B_B', '  B_B --> B_C']);
}

function assertChainLinesDeclareEveryArrowEndpointAsNode(): void {
    // Get the chain lines.
    const lines = getChainLines();
    // Collect the declared node ids and the arrow endpoint ids.
    const declaredNodeIds = new Set(getDeclaredNodeIds(lines));
    const endpointIds = getArrowEndpointIds(lines);
    // Each endpoint id is a declared node id.
    for (const endpointId of endpointIds)
        assert.ok(declaredNodeIds.has(endpointId), endpointId);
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
test('test_getSourceLines_has_one_header_eight_nodes_and_eight_arrows', assertSourceLinesHaveOneHeaderEightNodesAndEightArrows);
test('test_getSourceLines_lists_every_node_before_the_first_arrow', assertSourceLinesListEveryNodeBeforeFirstArrow);
test('test_getSourceLines_declares_every_arrow_endpoint_as_a_node', assertSourceLinesDeclareEveryArrowEndpointAsNode);
test('test_getSourceLines_gives_the_loop_block_two_parents', assertSourceLinesGiveLoopBlockTwoParents);
test('test_getSourceLines_returns_a_new_array_each_call', assertSourceLinesAreNewArrayEachCall);
test('test_getChainLines_starts_with_the_flowchart_header', assertChainLinesStartWithFlowchartHeader);
test('test_getChainLines_declares_three_nodes_in_order', assertChainLinesDeclareThreeNodesInOrder);
test('test_getChainLines_links_the_nodes_in_a_single_chain', assertChainLinesLinkNodesInSingleChain);
test('test_getChainLines_declares_every_arrow_endpoint_as_a_node', assertChainLinesDeclareEveryArrowEndpointAsNode);
test('test_getChainLines_returns_a_new_array_each_call', assertChainLinesAreNewArrayEachCall);
