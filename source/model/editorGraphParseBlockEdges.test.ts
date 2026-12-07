import { test } from "node:test";
import assert from "node:assert/strict";
import { filterBlockEdges } from "./editorGraphParseBlockEdges.ts";

function assertBlockEdgesLeaveOutEveryEdgeThatTouchesASubgraph(): void {
    const kept = { from: 'B_A', to: 'B_B', label: '', lineIndex: 1 };
    const fromSubgraph = { from: 'group', to: 'B_B', label: '', lineIndex: 2 };
    const toSubgraph = { from: 'B_A', to: 'group', label: '', lineIndex: 3 };
    assert.deepEqual(filterBlockEdges([kept, fromSubgraph, toSubgraph], new Set(['group'])), [kept]);
}
test("test_block_edges_leave_out_every_edge_that_touches_a_subgraph", assertBlockEdgesLeaveOutEveryEdgeThatTouchesASubgraph);
