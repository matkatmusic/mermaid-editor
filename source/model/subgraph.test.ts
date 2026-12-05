import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { validateSubgraphId } from "./node-name.ts";
import { buildSubgraphTitledSource, findSubgraph } from "./subgraph.ts";

function getSource(): string {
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

function assertSubgraphTitleIsRead(line: string, label: string): void {
    assert.deepEqual(findSubgraph(["flowchart TD", `  ${line}`], "group"), { id: "group", label, lineIndex: 1 });
}

function assertBlockIdIsNotFoundAsSubgraph(): void {
    assert.equal(findSubgraph(getSource().split("\n"), "B_One"), undefined);
}

function assertSubgraphTitleEditWritesLine(label: string, writtenLine: string): void {
    const source = getSource();
    const lines = source.split("\n");
    const titled = buildSubgraphTitledSource(lines, findSubgraph(lines, "other")!, label);
    assert.equal(titled, source.replace("  subgraph other", writtenLine));
}

function assertSubgraphIdIsRefused(newName: string, error: string): void {
    assert.deepEqual(validateSubgraphId(parseEditorGraph(getSource()).graph, "group", newName), { error });
}

function assertSubgraphNameGetsSgPrefix(newName: string): void {
    assert.deepEqual(validateSubgraphId(parseEditorGraph(getSource()).graph, "group", newName), { fullId: `SG_${newName}` });
}

test("test_find_subgraph_reads_the_title_of_the_line_subgraph group", assertSubgraphTitleIsRead.bind(null, "subgraph group", "group"));
test("test_find_subgraph_reads_the_title_of_the_line_subgraph group [The group]", assertSubgraphTitleIsRead.bind(null, "subgraph group [The group]", "The group"));
test("test_find_subgraph_reads_the_title_of_the_line_subgraph group[The group]", assertSubgraphTitleIsRead.bind(null, "subgraph group[The group]", "The group"));
test('test_find_subgraph_reads_the_title_of_the_line_subgraph group ["The group"]', assertSubgraphTitleIsRead.bind(null, 'subgraph group ["The group"]', "The group"));

test("test_find_subgraph_finds_nothing_for_a_block_id", assertBlockIdIsNotFoundAsSubgraph);

test("test_a_subgraph_title_edit_writes_the_line_for_the_title_New title", assertSubgraphTitleEditWritesLine.bind(null, "New title", "  subgraph other [New title]"));
test("test_a_subgraph_title_edit_writes_the_line_for_the_title_Two (b)", assertSubgraphTitleEditWritesLine.bind(null, "Two (b)", '  subgraph other ["Two (b)"]'));
test("test_a_subgraph_title_edit_writes_the_line_for_the_title_", assertSubgraphTitleEditWritesLine.bind(null, "", "  subgraph other"));

test("test_a_subgraph_id_is_refused_when_it_is_", assertSubgraphIdIsRefused.bind(null, "", "error: node name cannot be empty"));
test("test_a_subgraph_id_is_refused_when_it_is_my group", assertSubgraphIdIsRefused.bind(null, "my group", "error: node names cannot contain space"));
// ["B_One", "error: B_One is already used"], ["other", "error: other is already used"],
test("test_a_subgraph_id_is_refused_when_it_is_other", assertSubgraphIdIsRefused.bind(null, "other", "error: SG_other is already used"));

// for (const newId of ["group", "box_2"]) {
//     test(`test_a_subgraph_id_is_accepted_when_it_is_${newId}`, () => {
//         assert.deepEqual(validateSubgraphId(parseEditorGraph(source).graph, "group", newId), { fullId: newId });
//     });
// }
test("test_a_subgraph_name_gets_the_SG_prefix_when_it_is_group", assertSubgraphNameGetsSgPrefix.bind(null, "group"));
test("test_a_subgraph_name_gets_the_SG_prefix_when_it_is_box_2", assertSubgraphNameGetsSgPrefix.bind(null, "box_2"));
test("test_a_subgraph_name_gets_the_SG_prefix_when_it_is_end", assertSubgraphNameGetsSgPrefix.bind(null, "end"));
test("test_a_subgraph_name_gets_the_SG_prefix_when_it_is_B_One", assertSubgraphNameGetsSgPrefix.bind(null, "B_One"));
