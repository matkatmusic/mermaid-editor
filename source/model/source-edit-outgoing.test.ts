import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { removeOutgoing, replaceOutgoing } from "./source-edit-outgoing.ts";

function parseChainGraph() {
    return parseEditorGraph('flowchart TD\n  A["a"]\n  B["b"]\n  C["c"]\n  A --> B\n  B --> C').graph;
}

function test_replaceOutgoing_points_the_node_at_the_new_destination() {
    const result = replaceOutgoing("A", "C", parseChainGraph());
    assert.ok(result.includes("  A --> C"));
    assert.ok(!result.includes("A --> B"));
}

function test_replaceOutgoing_keeps_the_edges_of_other_nodes() {
    const result = replaceOutgoing("A", "C", parseChainGraph());
    assert.ok(result.includes("B --> C"));
}

function test_removeOutgoing_drops_the_outgoing_edge_and_adds_no_new_one() {
    const result = removeOutgoing("A", parseChainGraph());
    assert.ok(!result.includes("A -->"));
    assert.ok(result.includes("B --> C"));
}

test("test_replaceOutgoing_points_the_node_at_the_new_destination", test_replaceOutgoing_points_the_node_at_the_new_destination);
test("test_replaceOutgoing_keeps_the_edges_of_other_nodes", test_replaceOutgoing_keeps_the_edges_of_other_nodes);
test("test_removeOutgoing_drops_the_outgoing_edge_and_adds_no_new_one", test_removeOutgoing_drops_the_outgoing_edge_and_adds_no_new_one);
