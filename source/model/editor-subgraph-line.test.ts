import { test } from "node:test";
import assert from "node:assert/strict";
import { listSubgraphIds, parseSubgraphLine } from "./editor-subgraph-line.ts";

function assertSubgraphLineWithTitleGivesIdAndTitle() {
    assert.deepEqual(parseSubgraphLine("  subgraph group-1 [My title]"), { id: "group-1", title: "My title" });
}
function assertSubgraphLineWithQuotedTitleAndNoIdGivesNothing() {
    assert.equal(parseSubgraphLine('subgraph "My title"'), undefined);
}
function assertListSubgraphIdsCollectsIdOfEachSubgraphLine() {
    assert.deepEqual([...listSubgraphIds(["flowchart TD", "subgraph one", "  B_A[\"a\"]", "end", "subgraph two [Two]"])], ["one", "two"]);
}

test("test_a_subgraph_line_with_a_title_gives_an_id_and_a_title", assertSubgraphLineWithTitleGivesIdAndTitle);
test("test_a_subgraph_line_with_a_quoted_title_and_no_id_gives_nothing", assertSubgraphLineWithQuotedTitleAndNoIdGivesNothing);
test("test_list_subgraph_ids_collects_the_id_of_each_subgraph_line", assertListSubgraphIdsCollectsIdOfEachSubgraphLine);
