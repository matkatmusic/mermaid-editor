import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editor-graph-parse.ts';
// import { buildSubsetSource } from './subset-source.ts';
// import { buildPathSource, buildSubsetSource } from './subset-source.ts';
import { buildDownstreamSource, buildOnePathSource, buildPathSource, buildSubsetSource } from './subset-source.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
import type { FilteredRouteView } from './filtered-route-view-model.ts';

const SOURCE = [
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
    '  B_START --> Q_ASK',
    '  Q_ASK -- "agreed" --> Q_CHOICE_YES',
    '  Q_CHOICE_YES --> B_HIDDEN',
    '  Q_CHOICE_YES --> Q_ASK',
    '  class B_START warm',
    '  class B_HIDDEN cold',
].join('\n');

const SHOWN_IDS = ['B_START', 'Q_ASK', 'Q_CHOICE_YES'];
// The last arrow closes a loop back to Q_ASK.
const SHOWN_EDGES: Edge[] = [['B_START', 'Q_ASK'], ['Q_ASK', 'Q_CHOICE_YES'], ['Q_CHOICE_YES', 'Q_ASK']];

function buildShownSubset() {
    return buildSubsetSource(parseEditorGraph(SOURCE).graph, SHOWN_IDS, SHOWN_EDGES);
}

test('test_subset_source_declares_only_the_shown_blocks', () => {
    const { graph } = parseEditorGraph(buildShownSubset());
    assert.deepEqual([...graph.nodes.keys()], SHOWN_IDS);
});

test('test_subset_source_keeps_the_full_props_line_of_a_shown_block', () => {
    assert.ok(buildShownSubset().includes('  %% ==props==: {"blockId":"B_START","alignment":"left","justification":"right","width":240,"height":80,"note":"first"}'));
});

test('test_subset_source_drops_the_props_line_of_a_hidden_block', () => {
    assert.ok(!buildShownSubset().includes('B_HIDDEN'));
});

test('test_subset_source_writes_only_the_shown_arrows', () => {
    // Round trip: the subset parses with no problem, and holds each shown arrow of the loop once.
    const { graph, problems } = parseEditorGraph(buildShownSubset());
    assert.deepEqual(problems, []);
    assert.deepEqual(graph.edges.map((edge) => [edge.from, edge.to]), SHOWN_EDGES);
});

test('test_subset_source_keeps_the_label_of_a_shown_arrow', () => {
    const { graph } = parseEditorGraph(buildShownSubset());
    assert.deepEqual(graph.edges.map((edge) => edge.label), [undefined, 'agreed', undefined]);
});

test('test_subset_source_keeps_the_class_definition_and_class_line_of_shown_blocks_only', () => {
    const subset = buildShownSubset();
    assert.ok(subset.includes('  classDef warm fill:#f00,stroke:#000\n  class B_START warm'));
    assert.ok(!subset.includes('cold'));
});

test('test_subset_source_keeps_the_hexagon_or_diamond_shape_of_a_decision', () => {
    const subset = buildSubsetSource(parseEditorGraph(SOURCE).graph, ['Q_ASK', 'Q_OTHER'], []);
    assert.ok(subset.includes('  Q_ASK{{"Ask?"}}'));
    assert.ok(subset.includes('  Q_OTHER{"Other?"}'));
});

test('test_subset_source_keeps_the_flowchart_direction_line', () => {
    assert.equal(buildShownSubset().split('\n')[0], 'flowchart LR');
});

test('test_path_source_declares_each_block_once_and_each_arrow_once', () => {
    // The path goes round the loop back to Q_ASK.
    const pathSource = buildPathSource(parseEditorGraph(SOURCE).graph, ['B_START', 'Q_ASK', 'Q_CHOICE_YES', 'Q_ASK']);
    assert.equal(pathSource, buildShownSubset());
});

const BRANCH_SOURCE = [
    'flowchart LR',
    '  B_START["Start"]',
    '  Q_ASK{"Ask?"}',
    '  Q_CHOICE_YES["Yes"]',
    '  Q_CHOICE_NO["No"]',
    '  B_END["End"]',
    '  B_START --> Q_ASK',
    '  Q_ASK --> Q_CHOICE_YES',
    '  Q_ASK --> Q_CHOICE_NO',
    '  Q_CHOICE_NO --> B_END',
].join('\n');

function buildSecondChoiceView(): FilteredRouteView {
    return { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: { Q_ASK: 1 }, pathIds: null, shownNodeIds: [], protectedIds: [] };
}

test('test_one_path_source_returns_the_path_that_the_view_digits_name', () => {
    const { graph } = parseEditorGraph(BRANCH_SOURCE);
    const result = buildOnePathSource(buildSecondChoiceView(), graph);
    const pathIds = ['B_START', 'Q_ASK', 'Q_CHOICE_NO', 'B_END'];
    assert.deepEqual(result.pathIds, pathIds);
    assert.deepEqual(result.shownNodeIds, pathIds);
    assert.deepEqual(result.protectedIds, pathIds);
    assert.deepEqual(result.digits, [0, 1]);
    assert.deepEqual(result.diagram.decisionIds, ['Q_ASK']);
    assert.equal(result.source, buildPathSource(graph, pathIds));
});

test('test_one_path_source_writes_no_view_field', () => {
    const view = buildSecondChoiceView();
    buildOnePathSource(view, parseEditorGraph(BRANCH_SOURCE).graph);
    assert.deepEqual(view, buildSecondChoiceView());
});

test('test_downstream_source_with_no_route_returns_the_whole_source', () => {
    const { graph } = parseEditorGraph(BRANCH_SOURCE);
    assert.deepEqual(buildDownstreamSource(BRANCH_SOURCE, graph, []), {
        source: BRANCH_SOURCE,
        pathIds: null,
        shownNodeIds: ['B_START', 'Q_ASK', 'Q_CHOICE_YES', 'Q_CHOICE_NO', 'B_END'],
        protectedIds: [],
        hasNoPathNumber: false,
    });
});

test('test_downstream_source_shows_the_route_and_every_block_after_it', () => {
    const { graph } = parseEditorGraph(BRANCH_SOURCE);
    const routeIds = ['B_START', 'Q_ASK', 'Q_CHOICE_NO'];
    const result = buildDownstreamSource(BRANCH_SOURCE, graph, routeIds);
    assert.deepEqual(result.pathIds, null);
    assert.deepEqual(result.shownNodeIds, ['B_START', 'Q_ASK', 'Q_CHOICE_NO', 'B_END']);
    assert.deepEqual(result.protectedIds, routeIds);
    assert.equal(result.hasNoPathNumber, false);
    assert.ok(!result.source.includes('Q_CHOICE_YES'));
});

test('test_downstream_source_reports_a_route_with_no_path_number', () => {
    // No path number draws a route that does not begin at a start block.
    const { graph } = parseEditorGraph(BRANCH_SOURCE);
    assert.equal(buildDownstreamSource(BRANCH_SOURCE, graph, ['Q_ASK', 'Q_CHOICE_NO']).hasNoPathNumber, true);
});
