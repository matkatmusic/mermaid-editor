import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSubgraphPrefixedSource, findSubgraphPrefixRenames } from "./subgraph-prefix.ts";

function assertTakenPrefixedIdGetsANumber(): void {
    const lines = "flowchart TD\n  subgraph menu\n  end\n  subgraph SG_menu\n  end".split("\n");
    assert.deepEqual([...findSubgraphPrefixRenames(lines)], [["menu", "SG_menu_2"]]);
}

function assertSubgraphWithNoTitleKeepsOldIdAsTitle(): void {
    const text = "flowchart TD\n  subgraph menu\n  end";
    const renames = findSubgraphPrefixRenames(text.split("\n"));
    assert.equal(buildSubgraphPrefixedSource(text, renames), "flowchart TD\n  subgraph SG_menu [menu]\n  end");
}

test("test_a_taken_prefixed_id_gets_a_number", assertTakenPrefixedIdGetsANumber);

test("test_a_subgraph_with_no_title_keeps_its_old_id_as_the_title", assertSubgraphWithNoTitleKeepsOldIdAsTitle);
