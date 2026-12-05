import { test } from "node:test";
import assert from "node:assert/strict";
import { getInspectorMultiNodeStyle } from "./inspector-multi-node-style.ts";

function assertInspectorMultiNodeStyleHoldsOnlyMultiNodeRules(): void {
    const inspectorMultiNodeStyle = getInspectorMultiNodeStyle();
    // Scenario: check the first rule and the last rule.
    assert.ok(inspectorMultiNodeStyle.startsWith("  #multiNodeInspector {"));
    assert.ok(inspectorMultiNodeStyle.endsWith("{ stroke-width: 2px; }"));
    // Step: the single node rules are not here.
    assert.ok(!inspectorMultiNodeStyle.includes("#nodeInspector {"));
}

test("test_inspectorMultiNodeStyle_styles_the_multi_node_inspector", assertInspectorMultiNodeStyleHoldsOnlyMultiNodeRules);
