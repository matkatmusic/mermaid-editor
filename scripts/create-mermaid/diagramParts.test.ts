import { test } from "node:test";
import assert from "node:assert/strict";
import { addSameFileCallEdges, type DiagramParts } from "./diagramParts.ts";

function test_addSameFileCallEdges_wiresIntoCalleeAndBack(): void {
    // Scenario: box B_run_call calls helper, which has one exit.
    const parts: DiagramParts = {
        boxLines: [],
        edgeLines: [],
        functionExits: new Map([["helper", { entryId: "B_helper", exitIds: ["B_done"] }]]),
        funcDeclIds: new Set(),
        allCallSites: [{ callSiteId: "B_run_call", callee: "helper" }],
    };
    addSameFileCallEdges(parts);
    // Verify: one edge goes into the callee and one edge comes back from its exit.
    assert.deepEqual(parts.edgeLines, ["B_run_call --> B_helper", "B_done --> B_run_call"]);
}

test("test_addSameFileCallEdges_wiresIntoCalleeAndBack", test_addSameFileCallEdges_wiresIntoCalleeAndBack);
