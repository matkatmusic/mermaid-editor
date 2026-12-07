import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";

function getLoopEdges(): string[][] {
    return [
        ["B_START", "Q_ASK"],
        ["Q_ASK", "Q_CHOICE_ASK_YES"],
        ["Q_CHOICE_ASK_YES", "B_END"],
        ["Q_ASK", "Q_CHOICE_ASK_NO"],
        ["Q_CHOICE_ASK_NO", "Q_ASK"],
    ];
}

async function listPathIdsInBrowser(edges: string[][]): Promise<string[][]> {
    // const paths = await executeExpression(`JSON.stringify(listAllPathIds(${JSON.stringify(edges)}))`).then(JSON.parse);
    const json = await executeExpression<string>(`JSON.stringify(listAllPathIds(${JSON.stringify(edges)}))`);
    return JSON.parse(json) as string[][];
}

async function assertListAllPathIdsUsesEachEdgeOncePerPathAndLoopsBackToADecision() {
    // Scenario: "No" loops back to the decision, so that path then takes the other answer.
    const paths = await listPathIdsInBrowser(getLoopEdges());
    assert.deepEqual(paths, [
        ["B_START", "Q_ASK", "Q_CHOICE_ASK_YES", "B_END"],
        ["B_START", "Q_ASK", "Q_CHOICE_ASK_NO", "Q_ASK", "Q_CHOICE_ASK_YES", "B_END"],
    ]);
}

async function assertListAllPathIdsListsPathsFromEveryStartNode() {
    // Scenario: two start nodes with no incoming edge; paths from both are listed.
    const edges = [
        ["B_FIRST", "B_FIRST_END"],
        ["B_SECOND", "B_SECOND_END"],
    ];
    const paths = await listPathIdsInBrowser(edges);
    assert.deepEqual(paths, [
        ["B_FIRST", "B_FIRST_END"],
        ["B_SECOND", "B_SECOND_END"],
    ]);
}

function registerPathExportAllListIdsTests() {
    registerBrowserHooks(import.meta.url);
    test("test_list_all_path_ids_uses_each_edge_once_per_path_and_loops_back_to_a_decision", assertListAllPathIdsUsesEachEdgeOncePerPathAndLoopsBackToADecision);
    test("test_list_all_path_ids_lists_paths_from_every_start_node", assertListAllPathIdsListsPathsFromEveryStartNode);
}

describe("path export all list ids", registerPathExportAllListIdsTests);
