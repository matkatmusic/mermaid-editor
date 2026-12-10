// Behavioral checks for walkTypes.ts. Run alone: bun test ./scripts/create-mermaid/walkTypes.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CallSite, WalkOutcome } from "./walkTypes.ts";

function test_buildWalkOutcome_holdsCallSitesAndExitIds(): void {
    // Scenario: a WalkOutcome built from the declared fields keeps each value as written.
    const callSite: CallSite = { callSiteId: "call_1", callee: "readFile" };
    const outcome: WalkOutcome = {
        boxLines: ["box_1[\"read\"]"],
        edgeLines: [],
        openPaths: [["box_1"]],
        firstBoxId: "box_1",
        exitIds: ["box_1"],
        callSites: [callSite],
    };
    assert.equal(outcome.callSites[0].callee, "readFile");
    assert.deepEqual(outcome.exitIds, ["box_1"]);
}
test("test_buildWalkOutcome_holdsCallSitesAndExitIds", test_buildWalkOutcome_holdsCallSitesAndExitIds);
