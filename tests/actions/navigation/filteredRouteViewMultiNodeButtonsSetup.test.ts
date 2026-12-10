// No test here for executeMenuActionInView, createNodeClickAction, assertViewIsOffWithSelectionKept.  These helpers drive a live view, so only other tests cover them.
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

test('test_getSourceLines_has_one_header_eight_nodes_and_eight_arrows', assertSourceLinesHaveOneHeaderEightNodesAndEightArrows);
test('test_getSourceLines_declares_every_arrow_endpoint_as_a_node', assertSourceLinesDeclareEveryArrowEndpointAsNode);
test('test_getChainLines_declares_three_nodes_in_order', assertChainLinesDeclareThreeNodesInOrder);
test('test_getChainLines_links_the_nodes_in_a_single_chain', assertChainLinesLinkNodesInSingleChain);
test('test_getChainLines_declares_every_arrow_endpoint_as_a_node', assertChainLinesDeclareEveryArrowEndpointAsNode);
