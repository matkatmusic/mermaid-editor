/* eslint-disable check-file/filename-naming-convention -- a rename would edit files outside this job */
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterToFunctions, isFunctionLabel } from "../../source/model/functionRouting.ts";
import { parseRoutingGraph } from "../../source/model/function-routing-parse.ts";

function getSampleNodeLines(): string[] {
    return [
        '  B_ENTRY["entry point"]',
        '  B_CALLER["caller(x: number)"]',
        '  B_WORK["do work"]',
        '  Q_1{"ready?"}',
        '  Q_CHOICE_1_Y["Yes"]',
        '  B_CALLEE["callee(y: string)"]',
        '  B_HELPER["helper()"]',
    ];
}

function getSampleSource(): string {
    return [
        "flowchart TD",
        ...getSampleNodeLines(),
        "  B_ENTRY --> B_CALLER",
        "  B_CALLER --> B_WORK",
        "  B_WORK --> Q_1",
        "  Q_1 --> Q_CHOICE_1_Y",
        "  Q_CHOICE_1_Y --> B_CALLEE",
        "  B_CALLEE --> B_HELPER",
    ].join("\n");
}

function getExpectedSource(): string {
    return [
        "flowchart TD",
        '  B_CALLER["caller(x: number)"]',
        '  B_CALLEE["callee(y: string)"]',
        '  B_HELPER["helper()"]',
        "  B_CALLER --> B_CALLEE",
        "  B_CALLEE --> B_HELPER",
    ].join("\n");
}

function assertIsFunctionLabelMatchesCallSignatures() {
    // A label shaped identifier(...) is a function definition.
    assert.equal(isFunctionLabel("caller(x: number)"), true);
    assert.equal(isFunctionLabel("helper()"), true);
    assert.equal(isFunctionLabel("shouldBlock(marker: string, ...)"), true);
    // Prose and decision labels are not function definitions.
    assert.equal(isFunctionLabel("do work"), false);
    assert.equal(isFunctionLabel("parse (the thing)"), false);
    assert.equal(isFunctionLabel("ready?"), false);
}

function assertFilterToFunctionsKeepsOnlyFunctionNodesAndReroutesEdges() {
    // The filter drops every non-function node and reroutes edges directly between function nodes.
    assert.equal(filterToFunctions(getSampleSource()), getExpectedSource());
}

function assertFilterToFunctionsDoesNotBridgeThroughACallee() {
    // A caller links only to the function it directly reaches, not to functions its callee reaches.
    const output = filterToFunctions(getSampleSource());
    assert.equal(output.includes("B_CALLER --> B_HELPER"), false);
}

function assertFilterToFunctionsEndsARouteAtAnArrowToASubgraph() {
    // Functions only draws no arrow from B_A to B_B when the route passes through a subgraph.
    const output = filterToFunctions('flowchart TD\n  B_A["a()"]\n  subgraph group\n    B_B["b()"]\n  end\n  B_A --> group\n  group --> B_B');
    assert.equal(output.includes("-->"), false);
}

function assertParseRoutingGraphMarksDoubleBraceDecisionAsHexagon() {
    // A decision written with double braces is a hexagon.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_A{{"x"}}').nodes.get('Q_A')!.isHexagon, true);
    // A decision written with single braces is not a hexagon.
    assert.equal(parseRoutingGraph('flowchart TD\n  Q_B{"x"}').nodes.get('Q_B')!.isHexagon, false);
}

function main() {
    test("test_isFunctionLabel_matches_call_signatures", assertIsFunctionLabelMatchesCallSignatures);
    test("test_filterToFunctions_keeps_only_function_nodes_and_reroutes_edges", assertFilterToFunctionsKeepsOnlyFunctionNodesAndReroutesEdges);
    test("test_filterToFunctions_does_not_bridge_through_a_callee", assertFilterToFunctionsDoesNotBridgeThroughACallee);
    test("test_filterToFunctions_ends_a_route_at_an_arrow_to_a_subgraph", assertFilterToFunctionsEndsARouteAtAnArrowToASubgraph);
    test("test_parseRoutingGraph_marks_double_brace_decision_as_hexagon", assertParseRoutingGraphMarksDoubleBraceDecisionAsHexagon);
}

if (import.meta.main) {
    main();
}
