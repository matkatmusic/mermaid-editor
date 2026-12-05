import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../browser-harness.ts';
import { executeExpression, waitMilliseconds } from '../cdp.ts';
import { openEditorDrawer } from '../editor-helpers.ts';
import { dispatchMouseClickOnNode } from '../real-input.ts';
import { loadFilteredRouteViewSource } from '../filtered-route-view-helpers.ts';
import { parseEditorGraph } from '../../source/model/editor-graph-parse.ts';

class RouteSources {
    // The No choice reaches B_END through one more block. B_LOOP_A and B_LOOP_B have no start block.
    public static readonly route = [
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_ASK{{"Ask?"}}',
        '  Q_CHOICE_ASK_NO["No"]',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  B_LONG["Long way"]',
        '  B_END["End"]',
        '  B_LOOP_A["Loop A"]',
        '  B_LOOP_B["Loop B"]',
        '  B_START --> Q_ASK',
        '  Q_ASK --> Q_CHOICE_ASK_NO',
        '  Q_ASK --> Q_CHOICE_ASK_YES',
        '  Q_CHOICE_ASK_NO --> B_LONG',
        '  B_LONG --> B_END',
        '  Q_CHOICE_ASK_YES --> B_END',
        '  B_LOOP_A --> B_LOOP_B',
        '  B_LOOP_B --> B_LOOP_A',
    ].join('\n');

    // Q_ASK leads straight to the decision Q_NEXT.
    public static readonly decisionChain = [
        'flowchart TD',
        '  Q_ASK{{"Ask?"}}',
        '  Q_NEXT{{"Next?"}}',
        '  Q_CHOICE_NEXT_YES["Yes"]',
        '  B_END["End"]',
        '  Q_ASK --> Q_NEXT',
        '  Q_NEXT --> Q_CHOICE_NEXT_YES',
        '  Q_CHOICE_NEXT_YES --> B_END',
    ].join('\n');

    private constructor() {}
}

function buildRouteCall(nodeId: string, source: string = RouteSources.route) {
    const { graph } = parseEditorGraph(source);
    const edges: string[][] = [];
    for (const edge of graph.edges)
        edges.push([edge.from, edge.to]);
    const nodes = [...graph.nodes];
    return `findRouteIdsToNode(${JSON.stringify(nodeId)}, ${JSON.stringify(edges)}, { nodes: new Map(${JSON.stringify(nodes)}) })`;
}

async function findRouteIds(nodeId: string): Promise<string[]> {
    // return executeExpression(`JSON.stringify(${buildRouteCall(nodeId)})`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify(${buildRouteCall(nodeId)})`).then(JSON.parse);
}

async function listPhoneNodeIds(): Promise<string[]> {
    // return executeExpression("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id]')].map(el => el.dataset.nodeId))").then(JSON.parse);
}

async function assertRouteToBlockListsBlocksDecisionsAndChoicesInOrder() {
    await loadFilteredRouteViewSource(RouteSources.route);
    assert.deepEqual(await findRouteIds('B_LONG'), ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO', 'B_LONG']);
}

async function assertRouteToBlockIsTheShortestOfTwoRoutes() {
    await loadFilteredRouteViewSource(RouteSources.route);
    assert.deepEqual(await findRouteIds('B_END'), ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_YES', 'B_END']);
}

async function assertRouteToChoiceEndsAtThatChoice() {
    await loadFilteredRouteViewSource(RouteSources.route);
    assert.deepEqual(await findRouteIds('Q_CHOICE_ASK_YES'), ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_YES']);
}

async function assertRouteThroughDecisionToDecisionListsEachIdOnce() {
    await loadFilteredRouteViewSource(RouteSources.decisionChain);
    // const routeIds = await executeExpression(`JSON.stringify(${buildRouteCall('B_END', RouteSources.decisionChain)})`).then(JSON.parse);
    // const routeIds = await executeExpression<string>(`JSON.stringify(${buildRouteCall('B_END', RouteSources.decisionChain)})`).then(JSON.parse);
    const routeJson = await executeExpression<string>(`JSON.stringify(${buildRouteCall('B_END', RouteSources.decisionChain)})`);
    const routeIds = JSON.parse(routeJson) as string[];
    assert.deepEqual(routeIds, ['Q_ASK', 'Q_NEXT', 'Q_CHOICE_NEXT_YES', 'B_END']);
}

async function assertRouteSearchLeavesPhoneAnswersUnchanged() {
    // Click B_LONG so the phone holds an answer, then search a route through the other choice and draw again.
    await loadFilteredRouteViewSource(RouteSources.route);
    await dispatchMouseClickOnNode('B_LONG');
    // await waitMilliseconds(500);
    const idsBefore = await listPhoneNodeIds();
    await findRouteIds('Q_CHOICE_ASK_YES');
    await executeExpression('render()');
    // await waitMilliseconds(500);
    assert.deepEqual(await listPhoneNodeIds(), idsBefore);
}

async function assertRouteToBlockNoStartBlockReachesThrows() {
    await loadFilteredRouteViewSource(RouteSources.route);
    // The page returns the error text, because executeExpression does not throw for a page error.
    // const message = await executeExpression(`(() => { try { ${buildRouteCall('B_LOOP_A')}; return 'no error'; } catch (error) { return error.message; } })()`);
    const message = await executeExpression<string>(`(() => { try { ${buildRouteCall('B_LOOP_A')}; return 'no error'; } catch (error) { return error.message; } })()`);
    assert.match(message, /B_LOOP_A/);
}

function registerFilteredRouteViewRouteTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_route_to_a_block_lists_the_blocks_decisions_and_choices_in_order', assertRouteToBlockListsBlocksDecisionsAndChoicesInOrder);
    test('test_route_to_a_block_is_the_shortest_of_two_routes', assertRouteToBlockIsTheShortestOfTwoRoutes);
    test('test_route_to_a_choice_ends_at_that_choice', assertRouteToChoiceEndsAtThatChoice);
    test('test_route_through_a_decision_that_leads_to_a_decision_lists_each_id_once', assertRouteThroughDecisionToDecisionListsEachIdOnce);
    test('test_route_search_leaves_the_phone_answers_unchanged', assertRouteSearchLeavesPhoneAnswersUnchanged);
    test('test_route_to_a_block_that_no_start_block_reaches_throws', assertRouteToBlockNoStartBlockReachesThrows);
}

describe('filtered route view route', registerFilteredRouteViewRouteTests);
