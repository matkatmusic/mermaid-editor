import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBlocksLeadToOneNode, validateReferencesAreDeclared, collectPropsById } from "./editor-graph-parse-checks.ts";
import { buildPropsLine } from "./node-props.ts";
import type { DeclarationLine } from "./editor-graph-parse-declarations.ts";

function assertCheckReferencesAreDeclaredReportsAnUndeclaredId(): void {
    const problems: string[] = [];
    validateReferencesAreDeclared(new Map([["B_Missing", 2]]), new Map<string, DeclarationLine>(), new Set(), new Set(), problems);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^Line 3: id "B_Missing" must be declared on its own standalone line/);
}
test("test_check_references_are_declared_reports_an_undeclared_id", assertCheckReferencesAreDeclaredReportsAnUndeclaredId);

function assertCheckReferencesAreDeclaredSkipsASubgraphId(): void {
    const problems: string[] = [];
    validateReferencesAreDeclared(new Map([["SG", 0]]), new Map<string, DeclarationLine>(), new Set(["SG"]), new Set(), problems);
    assert.deepEqual(problems, []);
}
test("test_check_references_are_declared_skips_a_subgraph_id", assertCheckReferencesAreDeclaredSkipsASubgraphId);

function assertCheckBlocksLeadToOneNodeReportsABlockWithTwoExits(): void {
    const problems: string[] = [];
    validateBlocksLeadToOneNode([
        { from: "B_A", to: "B_B", label: "", lineIndex: 3 },
        { from: "B_A", to: "B_C", label: "", lineIndex: 4 },
    ], new Set(), problems);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^Line 4: block "B_A" leads to 2 nodes \(B_B, B_C\)/);
}
test("test_check_blocks_lead_to_one_node_reports_a_block_with_two_exits", assertCheckBlocksLeadToOneNodeReportsABlockWithTwoExits);

function assertCollectPropsByIdReportsAPropsLineOfAnUndeclaredId(): void {
    const problems: string[] = [];
    const propsById = collectPropsById([buildPropsLine({ blockId: "B_Missing" })], new Map<string, DeclarationLine>(), problems);
    assert.equal(propsById.size, 0);
    assert.deepEqual(problems, ['Line 1: the props line names "B_Missing", which is not declared.']);
}
test("test_collect_props_by_id_reports_a_props_line_of_an_undeclared_id", assertCollectPropsByIdReportsAPropsLineOfAnUndeclaredId);
