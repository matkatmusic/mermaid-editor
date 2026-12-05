import { test } from "node:test";
import assert from "node:assert/strict";
import { getInspectorSingleNodeStyle } from "./inspector-single-node-style.ts";

function assert_getInspectorSingleNodeStyle_styles_the_node_inspector_and_the_class_picker(): void {
    // Scenario: the style holds the rules of the inspector box and the class picker.
    const inspectorSingleNodeStyle = getInspectorSingleNodeStyle();
    // Step: check one rule of each.
    assert.ok(inspectorSingleNodeStyle.includes("#nodeInspector {"));
    assert.ok(inspectorSingleNodeStyle.includes(".class-picker-row:hover"));
    // Step: the multi node rules are not here.
    assert.ok(!inspectorSingleNodeStyle.includes("#multiNodeInspector {"));
}
test("test_getInspectorSingleNodeStyle_styles_the_node_inspector_and_the_class_picker", assert_getInspectorSingleNodeStyle_styles_the_node_inspector_and_the_class_picker);
