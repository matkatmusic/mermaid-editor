import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editorGraphParse.ts';
// import { buildSubsetSource } from './subsetSource.ts';
// import { buildPathSource, buildSubsetSource } from './subsetSource.ts';
// import { buildDownstreamSource, buildOnePathSource, buildPathSource, buildSubsetSource } from './subsetSource.ts';
import { buildPathSource, buildSubsetSource } from './subsetSource.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

function getSourceBlockLines(): string[] {
    return [
        'flowchart LR',
        '  classDef warm fill:#f00,stroke:#000',
        '  classDef cold fill:#00f,stroke:#000',
        '  %% ==props==: {"blockId":"B_START","alignment":"left","justification":"right","width":240,"height":80,"note":"first"}',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_OTHER{"Other?"}',
        '  Q_CHOICE_YES["Yes"]',
        '  %% ==props==: {"blockId":"B_HIDDEN","note":"hidden"}',
        '  B_HIDDEN["Hidden"]',
    ];
}

function getSourceArrowAndClassLines(): string[] {
    return [
        '  B_START --> Q_ASK',
        '  Q_ASK -- "agreed" --> Q_CHOICE_YES',
        '  Q_CHOICE_YES --> B_HIDDEN',
        '  Q_CHOICE_YES --> Q_ASK',
        '  class B_START warm',
        '  class B_HIDDEN cold',
    ];
}

function getSourceText(): string {
    return [...getSourceBlockLines(), ...getSourceArrowAndClassLines()].join('\n');
}

function getShownIds(): string[] {
    return ['B_START', 'Q_ASK', 'Q_CHOICE_YES'];
}

// The last arrow closes a loop back to Q_ASK.
function getShownEdges(): Edge[] {
    return [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_CHOICE_YES', 'Q_ASK']];
}

function buildShownSubset() {
    return buildSubsetSource(parseEditorGraph(getSourceText()).graph, getShownIds(), getShownEdges());
}

function assertSubsetDeclaresOnlyShownBlocks() {
    const { graph } = parseEditorGraph(buildShownSubset());
    assert.deepEqual([...graph.nodes.keys()], getShownIds());
}
test('test_subset_source_declares_only_the_shown_blocks', assertSubsetDeclaresOnlyShownBlocks);

function assertSubsetKeepsFullPropsLineOfShownBlock() {
    assert.ok(buildShownSubset().includes('  %% ==props==: {"blockId":"B_START","alignment":"left","justification":"right","width":240,"height":80,"note":"first"}'));
}
test('test_subset_source_keeps_the_full_props_line_of_a_shown_block', assertSubsetKeepsFullPropsLineOfShownBlock);

function assertSubsetDropsPropsLineOfHiddenBlock() {
    assert.ok(!buildShownSubset().includes('B_HIDDEN'));
}
test('test_subset_source_drops_the_props_line_of_a_hidden_block', assertSubsetDropsPropsLineOfHiddenBlock);

function assertSubsetWritesOnlyShownArrows() {
    // Round trip: the subset parses with no problem, and holds each shown arrow of the loop once.
    const { graph, problems } = parseEditorGraph(buildShownSubset());
    assert.deepEqual(problems, []);
    const edgeEnds: string[][] = [];
    for (const edge of graph.edges) {
        edgeEnds.push([edge.from, edge.to]);
    }
    assert.deepEqual(edgeEnds, getShownEdges());
}
test('test_subset_source_writes_only_the_shown_arrows', assertSubsetWritesOnlyShownArrows);

function assertSubsetKeepsLabelOfShownArrow() {
    const { graph } = parseEditorGraph(buildShownSubset());
    const edgeLabels: (string | undefined)[] = [];
    for (const edge of graph.edges) {
        edgeLabels.push(edge.label);
    }
    assert.deepEqual(edgeLabels, [undefined, 'agreed', undefined]);
}
test('test_subset_source_keeps_the_label_of_a_shown_arrow', assertSubsetKeepsLabelOfShownArrow);

function assertSubsetKeepsClassLinesOfShownBlocksOnly() {
    const subset = buildShownSubset();
    assert.ok(subset.includes('  classDef warm fill:#f00,stroke:#000\n  class B_START warm'));
    assert.ok(!subset.includes('cold'));
}
test('test_subset_source_keeps_the_class_definition_and_class_line_of_shown_blocks_only', assertSubsetKeepsClassLinesOfShownBlocksOnly);

function assertSubsetKeepsShapeOfDecision() {
    const subset = buildSubsetSource(parseEditorGraph(getSourceText()).graph, ['Q_ASK', 'Q_OTHER'], []);
    assert.ok(subset.includes('  Q_ASK{{"Ask?"}}'));
    assert.ok(subset.includes('  Q_OTHER{"Other?"}'));
}
test('test_subset_source_keeps_the_hexagon_or_diamond_shape_of_a_decision', assertSubsetKeepsShapeOfDecision);

function assertSubsetKeepsFlowchartDirectionLine() {
    assert.equal(buildShownSubset().split('\n')[0], 'flowchart LR');
}
test('test_subset_source_keeps_the_flowchart_direction_line', assertSubsetKeepsFlowchartDirectionLine);

function assertPathSourceDeclaresEachBlockOnceAndEachArrowOnce() {
    // The path goes round the loop back to Q_ASK.
    const pathSource = buildPathSource(parseEditorGraph(getSourceText()).graph, ['B_START', 'Q_ASK', 'Q_CHOICE_YES', 'Q_ASK']);
    assert.equal(pathSource, buildShownSubset());
}
test('test_path_source_declares_each_block_once_and_each_arrow_once', assertPathSourceDeclaresEachBlockOnceAndEachArrowOnce);
