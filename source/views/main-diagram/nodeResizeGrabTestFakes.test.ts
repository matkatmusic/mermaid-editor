import { test } from "bun:test";
import assert from "node:assert/strict";
import { createDecisionNode } from "./nodeResizeGrabTestFakes.ts";

function test_a_fake_decision_node_has_no_rectangle(): void {
    assert.equal(createDecisionNode(6).querySelector("rect"), null);
}

test("test_a_fake_decision_node_has_no_rectangle", test_a_fake_decision_node_has_no_rectangle);
