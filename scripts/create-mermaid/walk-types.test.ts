// Behavioral checks for walk-types.ts. Run alone: bun test ./scripts/create-mermaid/walk-types.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CallSite, WalkOutcome } from "./walk-types.ts";

test("test_walkOutcome_holdsCallSitesAndExitIds", () => {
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
});
