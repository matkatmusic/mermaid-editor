import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDuplicateIdProblem, parseEdgeEnd, storeDeclaration } from "./editor-graph-parse-declarations.ts";
import type { DeclarationLine } from "./editor-graph-parse-declarations.ts";

function assertParseEdgeEndKeepsHyphenatedSubgraphIdWhole() {
    const end = parseEdgeEnd("SG-one", new Set(["SG-one"]));
    assert.deepEqual(end, { id: "SG-one", shape: null, label: "" });
}
test("test_parse_edge_end_keeps_a_hyphenated_subgraph_id_whole", assertParseEdgeEndKeepsHyphenatedSubgraphIdWhole);

function assertParseEdgeEndReadsPlainTokenWhenHyphenIdIsNotSubgraph() {
    const end = parseEdgeEnd("B_A", new Set());
    assert.equal(end.id, "B_A");
}
test("test_parse_edge_end_reads_a_plain_token_when_the_hyphen_id_is_not_a_subgraph", assertParseEdgeEndReadsPlainTokenWhenHyphenIdIsNotSubgraph);

function assertBuildDuplicateIdProblemNamesBothLineNumbers() {
    assert.equal(buildDuplicateIdProblem("B_A", 4, 1), 'Line 5: id "B_A" is declared two times, first on line 2.');
}
test("test_build_duplicate_id_problem_names_both_line_numbers", assertBuildDuplicateIdProblemNamesBothLineNumbers);

function assertStoreDeclarationReportsSecondDeclarationOfSameId() {
    const declLines = new Map<string, DeclarationLine>();
    const problems: string[] = [];
    storeDeclaration(declLines, { id: "B_A", shape: "rect", label: "A" }, 1, problems);
    storeDeclaration(declLines, { id: "B_A", shape: "rect", label: "A2" }, 3, problems);
    assert.deepEqual(problems, ['Line 4: id "B_A" is declared two times, first on line 2.']);
    assert.equal(declLines.get("B_A")!.label, "A");
}
test("test_store_declaration_reports_a_second_declaration_of_the_same_id", assertStoreDeclarationReportsSecondDeclarationOfSameId);
