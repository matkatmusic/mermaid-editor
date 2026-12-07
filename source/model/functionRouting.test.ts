import { test } from "node:test";
import assert from "node:assert/strict";
import { filterToFunctions, isFunctionLabel } from "./functionRouting.ts";

function getSampleDiagramSource(): string {
    return [
        "flowchart TD",
        '  B_CALLER["caller(x: number)"]',
        '  B_WORK["do work"]',
        '  B_CALLEE["callee(y: string)"]',
        "  B_CALLER --> B_WORK",
        "  B_WORK --> B_CALLEE",
    ].join("\n");
}

function assertIsFunctionLabelAcceptsCallSignature(): void {
    // A label shaped identifier(...) is a function definition.
    assert.equal(isFunctionLabel("caller(x: number)"), true);
}

function assertIsFunctionLabelRejectsProse(): void {
    // A plain sentence is not a function definition.
    assert.equal(isFunctionLabel("do work"), false);
}

function assertFilterToFunctionsReroutesEdgesBetweenFunctionNodes(): void {
    // The non-function node B_WORK drops out and the caller links straight to the callee.
    const expected = [
        "flowchart TD",
        '  B_CALLER["caller(x: number)"]',
        '  B_CALLEE["callee(y: string)"]',
        "  B_CALLER --> B_CALLEE",
    ].join("\n");
    assert.equal(filterToFunctions(getSampleDiagramSource()), expected);
}

function assertFilterToFunctionsEndsARouteAtAnArrowToASubgraph(): void {
    // B_A leads to the subgraph and the subgraph leads to B_B: no arrow runs from B_A to B_B.
    const output = filterToFunctions('flowchart TD\n  B_A["a()"]\n  subgraph group\n    B_B["b()"]\n  end\n  B_A --> group\n  group --> B_B');
    assert.equal(output.includes("-->"), false);
}

test("test_isFunctionLabel_accepts_call_signature", assertIsFunctionLabelAcceptsCallSignature);
test("test_isFunctionLabel_rejects_prose", assertIsFunctionLabelRejectsProse);
test("test_filterToFunctions_reroutes_edges_between_function_nodes", assertFilterToFunctionsReroutesEdgesBetweenFunctionNodes);
test("test_filterToFunctions_ends_a_route_at_an_arrow_to_a_subgraph", assertFilterToFunctionsEndsARouteAtAnArrowToASubgraph);
