import { test } from "node:test";
import assert from "node:assert/strict";
import { InspectorBodyMarkup } from "./inspector-body-markup.ts";

function assertInspectorMarkupHoldsBothInspectors(): void {
    // Scenario: one aside holds both inspectors.  Step: check the aside and one id of each.
    const inspectorMarkup = InspectorBodyMarkup.getInstance().markup;
    assert.ok(inspectorMarkup.startsWith('<aside id="nodeInspector"'));
    assert.ok(inspectorMarkup.includes('id="nodeNameInput"'));
    assert.ok(inspectorMarkup.includes('id="multiNodeInspector"'));
    assert.ok(inspectorMarkup.endsWith("</aside>"));
}

test("test_inspectorMarkup_holds_the_single_node_and_the_multi_node_inspector", assertInspectorMarkupHoldsBothInspectors);
