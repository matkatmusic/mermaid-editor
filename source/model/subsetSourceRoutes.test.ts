import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEditorGraph } from './editorGraphParse.ts';
import { buildDownstreamSource, buildOnePathSource, buildPathSource } from './subsetSource.ts';
import type { FilteredRouteView } from './filtered-route-view-model.ts';

function getBranchSourceText(): string {
    return [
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
}

function buildSecondChoiceView(): FilteredRouteView {
    return { kind: 'onePath', clickedIds: [], clickHistory: [], startDigit: 0, decisionDigits: { Q_ASK: 1 }, pathIds: null, shownNodeIds: [], protectedIds: [] };
}

function assertOnePathSourceReturnsPathThatViewDigitsName() {
    const { graph } = parseEditorGraph(getBranchSourceText());
    const result = buildOnePathSource(buildSecondChoiceView(), graph);
    const pathIds = ['B_START', 'Q_ASK', 'Q_CHOICE_NO', 'B_END'];
    assert.deepEqual(result.pathIds, pathIds);
    assert.deepEqual(result.shownNodeIds, pathIds);
    assert.deepEqual(result.protectedIds, pathIds);
    assert.deepEqual(result.digits, [0, 1]);
    assert.deepEqual(result.diagram.decisionIds, ['Q_ASK']);
    assert.equal(result.source, buildPathSource(graph, pathIds));
}
test('test_one_path_source_returns_the_path_that_the_view_digits_name', assertOnePathSourceReturnsPathThatViewDigitsName);

function assertOnePathSourceWritesNoViewField() {
    const view = buildSecondChoiceView();
    buildOnePathSource(view, parseEditorGraph(getBranchSourceText()).graph);
    assert.deepEqual(view, buildSecondChoiceView());
}
test('test_one_path_source_writes_no_view_field', assertOnePathSourceWritesNoViewField);

function assertDownstreamSourceWithNoRouteReturnsWholeSource() {
    const branchSource = getBranchSourceText();
    const { graph } = parseEditorGraph(branchSource);
    assert.deepEqual(buildDownstreamSource(branchSource, graph, []), {
        source: branchSource,
        pathIds: null,
        shownNodeIds: ['B_START', 'Q_ASK', 'Q_CHOICE_YES', 'Q_CHOICE_NO', 'B_END'],
        protectedIds: [],
        hasNoPathNumber: false,
    });
}
test('test_downstream_source_with_no_route_returns_the_whole_source', assertDownstreamSourceWithNoRouteReturnsWholeSource);

function assertDownstreamSourceShowsRouteAndEveryBlockAfterIt() {
    const branchSource = getBranchSourceText();
    const { graph } = parseEditorGraph(branchSource);
    const routeIds = ['B_START', 'Q_ASK', 'Q_CHOICE_NO'];
    const result = buildDownstreamSource(branchSource, graph, routeIds);
    assert.deepEqual(result.pathIds, null);
    assert.deepEqual(result.shownNodeIds, ['B_START', 'Q_ASK', 'Q_CHOICE_NO', 'B_END']);
    assert.deepEqual(result.protectedIds, routeIds);
    assert.equal(result.hasNoPathNumber, false);
    assert.ok(!result.source.includes('Q_CHOICE_YES'));
}
test('test_downstream_source_shows_the_route_and_every_block_after_it', assertDownstreamSourceShowsRouteAndEveryBlockAfterIt);

function assertDownstreamSourceReportsRouteWithNoPathNumber() {
    // No path number draws a route that does not begin at a start block.
    const branchSource = getBranchSourceText();
    const { graph } = parseEditorGraph(branchSource);
    assert.equal(buildDownstreamSource(branchSource, graph, ['Q_ASK', 'Q_CHOICE_NO']).hasNoPathNumber, true);
}
test('test_downstream_source_reports_a_route_with_no_path_number', assertDownstreamSourceReportsRouteWithNoPathNumber);
