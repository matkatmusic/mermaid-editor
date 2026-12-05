import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildSubgraphRenamedSource } from "./subgraph-rename.ts";

function getGroupSource(): string {
    return `flowchart TD
  B_Start["The group starts"]
  subgraph group [The group]
    B_One["One"]
  end
  subgraph other
    B_Other["Other"]
  end
  B_Start -- "to the group" --> group
  group --> B_Other
  classDef group fill:#ff0000,stroke:#000000
  class B_One,group group`;
}

function test_assertSubgraphRenameChangesOnlyTheSubgraphLineTheArrowEndsAndTheClassLine(): void {
    const source = getGroupSource();
    const { graph } = parseEditorGraph(source);
    const withSubgraphLine = source.replace("subgraph group [The group]", "subgraph box [The group]");
    const withArrowIn = withSubgraphLine.replace('--> group\n', '--> box\n');
    const withArrowOut = withArrowIn.replace("  group --> B_Other", "  box --> B_Other");
    const expected = withArrowOut.replace("class B_One,group group", "class B_One,box group");
    assert.equal(buildSubgraphRenamedSource(graph, "group", "box"), expected);
}

function test_assertSubgraphRenameChangesTheEndsOfTheInvisibleLinks(): void {
    const linked = "flowchart TD\n  subgraph one\n  end\n  one ~~~ two ~~~ one\n  subgraph two\n  end";
    const expected = "flowchart TD\n  subgraph SG_one\n  end\n  SG_one ~~~ two ~~~ SG_one\n  subgraph two\n  end";
    assert.equal(buildSubgraphRenamedSource(parseEditorGraph(linked).graph, "one", "SG_one"), expected);
}

test("test_a_subgraph_rename_changes_only_the_subgraph_line_the_arrow_ends_and_the_class_line", test_assertSubgraphRenameChangesOnlyTheSubgraphLineTheArrowEndsAndTheClassLine);
test("test_a_subgraph_rename_changes_the_ends_of_the_invisible_links", test_assertSubgraphRenameChangesTheEndsOfTheInvisibleLinks);
