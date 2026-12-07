// No test, because the function starts tmux, claude, a network call or a live model:
// - executeMenuActionInView
// No test, because the function calls code the script could not trace:
// - createNodeClickAction
// - assertViewIsOffWithSelectionKept
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSourceLines, getChainLines } from './filtered-route-view-multi-node-buttons-setup.ts';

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

test('test_getSourceLines_starts_with_the_flowchart_header', () => {
    // Get the source lines.
    const lines = getSourceLines();
    // The first line is the flowchart header.
    assert.equal(lines[0], 'flowchart TD');
});

test('test_getSourceLines_has_one_header_eight_nodes_and_eight_arrows', () => {
    // Get the source lines.
    const lines = getSourceLines();
    // Count the header, the node lines and the arrow lines.
    const headerCount = lines.filter((line) => line === 'flowchart TD').length;
    const nodeCount = getDeclaredNodeIds(lines).length;
    const arrowCount = lines.filter((line) => line.includes(' --> ')).length;
    assert.equal(headerCount, 1);
    assert.equal(nodeCount, 8);
    assert.equal(arrowCount, 8);
    assert.equal(lines.length, 17);
});

test('test_getSourceLines_lists_every_node_before_the_first_arrow', () => {
    // Get the source lines.
    const lines = getSourceLines();
    // Find the first arrow line and the last node line.
    const firstArrowIndex = lines.findIndex((line) => line.includes(' --> '));
    const lastNodeIndex = lines.findLastIndex((line) => /^ {2}\w+[[{]/.test(line));
    // Every node line comes before the first arrow line.
    assert.ok(lastNodeIndex < firstArrowIndex);
});

test('test_getSourceLines_declares_every_arrow_endpoint_as_a_node', () => {
    // Get the source lines.
    const lines = getSourceLines();
    // Collect the declared node ids and the arrow endpoint ids.
    const declaredNodeIds = new Set(getDeclaredNodeIds(lines));
    const endpointIds = getArrowEndpointIds(lines);
    // Each endpoint id is a declared node id.
    for (const endpointId of endpointIds)
        assert.ok(declaredNodeIds.has(endpointId), endpointId);
});

test('test_getSourceLines_gives_the_loop_block_two_parents', () => {
    // Get the source lines.
    const lines = getSourceLines();
    // Count the arrows that end at the loop block.
    const parentCount = lines.filter((line) => line.endsWith(' --> B_C')).length;
    // The loop block has the two start blocks plus the loop-back block as parents.
    assert.equal(parentCount, 3);
});

test('test_getSourceLines_returns_a_new_array_each_call', () => {
    // Get the lines once and change them.
    const firstLines = getSourceLines();
    firstLines.length = 0;
    // Get the lines again.
    const secondLines = getSourceLines();
    // The second array is not changed by the first.
    assert.equal(secondLines.length, 17);
    assert.notEqual(secondLines, firstLines);
});

test('test_getChainLines_starts_with_the_flowchart_header', () => {
    // Get the chain lines.
    const lines = getChainLines();
    // The first line is the flowchart header.
    assert.equal(lines[0], 'flowchart TD');
});

test('test_getChainLines_declares_three_nodes_in_order', () => {
    // Get the chain lines.
    const lines = getChainLines();
    // Read the declared node ids.
    const declaredNodeIds = getDeclaredNodeIds(lines);
    // The nodes are A, B and C in that order.
    assert.deepEqual(declaredNodeIds, ['B_A', 'B_B', 'B_C']);
});

test('test_getChainLines_links_the_nodes_in_a_single_chain', () => {
    // Get the chain lines.
    const lines = getChainLines();
    // Keep only the arrow lines.
    const arrowLines = lines.filter((line) => line.includes(' --> '));
    // A points to B, and B points to C.
    assert.deepEqual(arrowLines, ['  B_A --> B_B', '  B_B --> B_C']);
});

test('test_getChainLines_declares_every_arrow_endpoint_as_a_node', () => {
    // Get the chain lines.
    const lines = getChainLines();
    // Collect the declared node ids and the arrow endpoint ids.
    const declaredNodeIds = new Set(getDeclaredNodeIds(lines));
    const endpointIds = getArrowEndpointIds(lines);
    // Each endpoint id is a declared node id.
    for (const endpointId of endpointIds)
        assert.ok(declaredNodeIds.has(endpointId), endpointId);
});

test('test_getChainLines_returns_a_new_array_each_call', () => {
    // Get the lines once and change them.
    const firstLines = getChainLines();
    firstLines.length = 0;
    // Get the lines again.
    const secondLines = getChainLines();
    // The second array is not changed by the first.
    assert.equal(secondLines.length, 6);
    assert.notEqual(secondLines, firstLines);
});
