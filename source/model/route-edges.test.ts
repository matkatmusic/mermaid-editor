import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPathEdges, collectDownstreamEdges, findShortestRouteIds, listRouteAndDownstreamEdges } from './route-edges.ts';
import type { Edge } from './editor-types.ts';

function assertPathEdgesListEachArrowOfALoopingPathOnce(): void {
    // The path goes round the loop A, B twice before it leaves to C.
    assert.deepEqual(buildPathEdges(['A', 'B', 'A', 'B', 'C']), [['A', 'B'], ['B', 'A'], ['B', 'C']]);
}
test('test_path_edges_list_each_arrow_of_a_looping_path_once', assertPathEdgesListEachArrowOfALoopingPathOnce);

function assertDownstreamArrowsReachEveryEndAfterTheBlock(): void {
    // The arrow before B is not downstream of B.
    const edges: Edge[] = [['A', 'B'], ['B', 'C'], ['B', 'D'], ['C', 'E']];
    assert.deepEqual(collectDownstreamEdges('B', edges), [['B', 'C'], ['B', 'D'], ['C', 'E']]);
}
test('test_downstream_arrows_reach_every_end_after_the_block', assertDownstreamArrowsReachEveryEndAfterTheBlock);

function assertDownstreamArrowsStopOnALoop(): void {
    const edges: Edge[] = [['A', 'B'], ['B', 'C'], ['C', 'B']];
    assert.deepEqual(collectDownstreamEdges('B', edges), [['B', 'C'], ['C', 'B']]);
}
test('test_downstream_arrows_stop_on_a_loop', assertDownstreamArrowsStopOnALoop);

// A reaches E through B in one step less than through C and D.
function getTwoRoutes(): Edge[] {
    return [['A', 'C'], ['C', 'D'], ['D', 'E'], ['A', 'B'], ['B', 'E']];
}

function assertShortestRouteGoesFromOneBlockToALaterBlock(): void {
    assert.deepEqual(findShortestRouteIds('C', 'E', getTwoRoutes()), ['C', 'D', 'E']);
}
test('test_shortest_route_goes_from_one_block_to_a_later_block', assertShortestRouteGoesFromOneBlockToALaterBlock);

function assertShortestRouteTakesTheShorterOfTwoRoutes(): void {
    assert.deepEqual(findShortestRouteIds('A', 'E', getTwoRoutes()), ['A', 'B', 'E']);
}
test('test_shortest_route_takes_the_shorter_of_two_routes', assertShortestRouteTakesTheShorterOfTwoRoutes);

function assertShortestRouteWithNoWayToTheBlockThrows(): void {
    function findShortestRouteFromEToA(): string[] {
        return findShortestRouteIds('E', 'A', getTwoRoutes());
    }
    assert.throws(findShortestRouteFromEToA, /E to A/);
}
test('test_shortest_route_with_no_way_to_the_block_throws', assertShortestRouteWithNoWayToTheBlockThrows);

function assertRouteAndDownstreamArrowsListEachArrowOnce(): void {
    const edges: Edge[] = [['S', 'A'], ['A', 'B'], ['B', 'A'], ['B', 'C']];
    assert.deepEqual(listRouteAndDownstreamEdges(['S', 'A', 'B'], edges), [['S', 'A'], ['A', 'B'], ['B', 'A'], ['B', 'C']]);
}
test('test_route_and_downstream_arrows_list_each_arrow_once', assertRouteAndDownstreamArrowsListEachArrowOnce);
