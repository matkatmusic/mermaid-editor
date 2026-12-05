import { test } from "node:test";
import assert from "node:assert/strict";
import type { EditorEdge, EditorGraph, EditorNode } from "./editor-types.ts";
import { appendInlineDecl, appendInlineDeclaration, listIdsWithChoices } from "./source-edit-inline-declarations.ts";

function createNode(id: string, kind: EditorNode["kind"], lineIndex: number): EditorNode {
    return { id, kind, label: id, note: "", lineIndex, isHexagon: false };
}

function createGraph(nodes: EditorNode[], edges: EditorEdge[]): EditorGraph {
    const nodeMap = new Map<string, EditorNode>();
    for (const node of nodes)
        nodeMap.set(node.id, node);
    return { lines: [], nodes: nodeMap, edges, allEdges: edges };
}

function assertAppendInlineDeclAddsTheDeclarationWhenTheNodeIsOnTheEdgeLine(): void {
    // Step: node B is declared on the edge line. Check its declaration is added.
    const graph = createGraph([createNode("B", "block", 3)], []);
    const newLines: string[] = [];
    appendInlineDecl({ from: "A", to: "B", lineIndex: 3 }, "B", graph, newLines);
    assert.deepEqual(newLines, ['  B["B"]']);
}

function assertAppendInlineDeclAddsNothingWhenTheNodeIsOnAnotherLine(): void {
    // Step: node B is declared on another line. Check nothing is added.
    const graph = createGraph([createNode("B", "block", 1)], []);
    const newLines: string[] = [];
    appendInlineDecl({ from: "A", to: "B", lineIndex: 3 }, "B", graph, newLines);
    assert.deepEqual(newLines, []);
}

function assertAppendInlineDeclarationAddsTheDeclarationOnceForARepeatedId(): void {
    // Step: ask twice for the same node on the edge line. Check one line is added.
    const graph = createGraph([createNode("B", "block", 3)], []);
    const newLines: string[] = [];
    const restoredIds = new Set<string>();
    const edge = { from: "A", to: "B", lineIndex: 3 };
    appendInlineDeclaration(newLines, restoredIds, graph, edge, "B");
    appendInlineDeclaration(newLines, restoredIds, graph, edge, "B");
    assert.deepEqual(newLines, ['  B["B"]']);
}

function assertAppendInlineDeclarationAddsNothingWhenTheNodeIsOnAnotherLine(): void {
    // Step: node B is declared on another line. Check nothing is added.
    const graph = createGraph([createNode("B", "block", 1)], []);
    const newLines: string[] = [];
    appendInlineDeclaration(newLines, new Set<string>(), graph, { from: "A", to: "B", lineIndex: 3 }, "B");
    assert.deepEqual(newLines, []);
}

function assertListIdsWithChoicesAddsTheChoicesOfAQuestion(): void {
    // Step: question Q has choice C and block B. Check the result holds Q and C only.
    const edges = [
        { from: "Q", to: "C", lineIndex: 1 },
        { from: "Q", to: "B", lineIndex: 2 },
    ];
    const graph = createGraph([createNode("Q", "question", 0), createNode("C", "choice", 1), createNode("B", "block", 2)], edges);
    assert.deepEqual([...listIdsWithChoices(graph, ["Q"])], ["Q", "C"]);
}

function assertListIdsWithChoicesIgnoresChoicesOfAnIdThatIsNotListed(): void {
    // Step: question Q is not in the id list. Check its choice is not added.
    const graph = createGraph([createNode("Q", "question", 0), createNode("C", "choice", 1)], [{ from: "Q", to: "C", lineIndex: 1 }]);
    assert.deepEqual([...listIdsWithChoices(graph, ["B"])], ["B"]);
}

function assertListIdsWithChoicesIgnoresEdgesFromANonQuestion(): void {
    // Step: block B points to choice C. Check C is not added.
    const graph = createGraph([createNode("B", "block", 0), createNode("C", "choice", 1)], [{ from: "B", to: "C", lineIndex: 1 }]);
    assert.deepEqual([...listIdsWithChoices(graph, ["B"])], ["B"]);
}

test("test_appendInlineDecl_adds_the_declaration_when_the_node_is_on_the_edge_line", assertAppendInlineDeclAddsTheDeclarationWhenTheNodeIsOnTheEdgeLine);

test("test_appendInlineDecl_adds_nothing_when_the_node_is_on_another_line", assertAppendInlineDeclAddsNothingWhenTheNodeIsOnAnotherLine);

test("test_appendInlineDeclaration_adds_the_declaration_once_for_a_repeated_id", assertAppendInlineDeclarationAddsTheDeclarationOnceForARepeatedId);

test("test_appendInlineDeclaration_adds_nothing_when_the_node_is_on_another_line", assertAppendInlineDeclarationAddsNothingWhenTheNodeIsOnAnotherLine);

test("test_listIdsWithChoices_adds_the_choices_of_a_question", assertListIdsWithChoicesAddsTheChoicesOfAQuestion);

test("test_listIdsWithChoices_ignores_choices_of_an_id_that_is_not_listed", assertListIdsWithChoicesIgnoresChoicesOfAnIdThatIsNotListed);

test("test_listIdsWithChoices_ignores_edges_from_a_non_question", assertListIdsWithChoicesIgnoresEdgesFromANonQuestion);
