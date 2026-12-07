import { test } from "node:test";
import assert from "node:assert/strict";
import * as nodeInspectorInlineEdit from "./nodeInspectorInlineEdit.ts";

function assertRetiredInlineEditModuleExportsNothing() {
    // Scenario: the inline edit is retired, so the module has no exports.
    assert.deepEqual(Object.keys(nodeInspectorInlineEdit), []);
}

test("test_nodeInspectorInlineEdit_exports_nothing_while_retired", assertRetiredInlineEditModuleExportsNothing);
