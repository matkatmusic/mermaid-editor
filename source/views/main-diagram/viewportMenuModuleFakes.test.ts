import { test } from "bun:test";
import assert from "node:assert/strict";
import { createFakeEditorEventsModule, MenuTestMemory } from "./viewportMenuModuleFakes.ts";

function assertFakeClickedNodeSelectionIsRecorded(): void {
    // Scenario: the fake node click keeps the node for the menu tests.  Step: click node A.
    MenuTestMemory.resetInstance();
    createFakeEditorEventsModule().selectClickedNode({ nodeId: "A" });
    // Step: node A is recorded as clicked and as selected.
    assert.deepEqual(MenuTestMemory.getInstance().clickedNodeSelections, ["A"]);
    assert.deepEqual(MenuTestMemory.getInstance().selectedNodeIds, ["A"]);
}

test("test_a_fake_node_click_records_and_selects_the_node", assertFakeClickedNodeSelectionIsRecorded);
