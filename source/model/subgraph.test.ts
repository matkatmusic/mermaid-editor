import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { checkSubgraphId } from "./node-name.ts";
import { buildSubgraphRenamedSource, buildSubgraphTitledSource, findSubgraph } from "./subgraph.ts";

const source = `flowchart TD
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

for (const [line, label] of [
    ["subgraph group", "group"],
    ["subgraph group [The group]", "The group"],
    ["subgraph group[The group]", "The group"],
    ['subgraph group ["The group"]', "The group"],
]) {
    test(`test_find_subgraph_reads_the_title_of_the_line_${line}`, () => {
        assert.deepEqual(findSubgraph(["flowchart TD", `  ${line}`], "group"), { id: "group", label, lineIndex: 1 });
    });
}

test("test_find_subgraph_finds_nothing_for_a_block_id", () => {
    assert.equal(findSubgraph(source.split("\n"), "B_One"), undefined);
});

test("test_a_subgraph_rename_changes_only_the_subgraph_line_the_arrow_ends_and_the_class_line", () => {
    const { graph } = parseEditorGraph(source);
    const expected = source
        .replace("subgraph group [The group]", "subgraph box [The group]")
        .replace('--> group\n', '--> box\n')
        .replace("  group --> B_Other", "  box --> B_Other")
        .replace("class B_One,group group", "class B_One,box group");
    assert.equal(buildSubgraphRenamedSource(graph, "group", "box"), expected);
});

test("test_a_subgraph_rename_changes_the_ends_of_the_invisible_links", () => {
    const linked = "flowchart TD\n  subgraph one\n  end\n  one ~~~ two ~~~ one\n  subgraph two\n  end";
    const expected = "flowchart TD\n  subgraph SG_one\n  end\n  SG_one ~~~ two ~~~ SG_one\n  subgraph two\n  end";
    assert.equal(buildSubgraphRenamedSource(parseEditorGraph(linked).graph, "one", "SG_one"), expected);
});

function renameGroupToBoxInLine(line: string) {
    const lines = `flowchart TD\n  subgraph group\n  end\n${line}`;
    return buildSubgraphRenamedSource(parseEditorGraph(lines).graph, "group", "box").split("\n").slice(3).join("\n");
}

// Mermaid 12 link forms. The word "group" inside a link text is not an arrow end.
for (const link of [
    "-->", "---", "---->", "-.->", "-.-", "-..->", "==>", "===", "~~~", "--o", "--x", "<-->", "o--o", "x==x", "<-.->",
    "-- group -->", "--group-->", "-- group ---", "-->|group|", "---|group|", '-- "to group" -->',
    "-. group .->", "-. group .-", "== group ==>", "== group ===", "-.->|group|", "==>|group|", "~~~|group|",
]) {
    test(`test_a_subgraph_rename_changes_both_ends_of_the_link_${link}`, () => {
        assert.equal(renameGroupToBoxInLine(`  group ${link} B_Other`), `  box ${link} B_Other`);
        assert.equal(renameGroupToBoxInLine(`  B_Other ${link} group`), `  B_Other ${link} box`);
    });
}

for (const [line, expected] of [
    ["  B_One --> group --> B_Other", "  B_One --> box --> B_Other"],
    ["  B_One --- group -.-> B_Other ==> group", "  B_One --- box -.-> B_Other ==> box"],
    ["  B_One --- group --> B_Other", "  B_One --- box --> B_Other"],
    ["  group & B_One --> B_Other", "  box & B_One --> B_Other"],
    ["  B_One & group --> B_Other", "  B_One & box --> B_Other"],
    ["  B_One --> B_Other & group", "  B_One --> B_Other & box"],
    ["  B_One --- group & B_Other", "  B_One --- box & B_Other"],
    ["  group---B_Other;B_Other-.->group", "  box---B_Other;B_Other-.->box"],
    ['  B_One["group --> group"] --- group', '  B_One["group --> group"] --- box'],
    ["  Q_One{{group}} --- group", "  Q_One{{group}} --- box"],
]) {
    test(`test_a_subgraph_rename_changes_the_ends_in_the_line_${line}`, () => {
        assert.equal(renameGroupToBoxInLine(line), expected);
    });
}

for (const line of [
    "  %% group --> group",
    "  my_group --- group_2",
    "  B_One:::group --> B_Other",
    "  B_One group@--> B_Other",
    "  subgraph other [group --- group]",
    "  classDef group fill:#ff0000",
    '  B_One["The group"]',
]) {
    test(`test_a_subgraph_rename_keeps_the_line_${line}`, () => {
        assert.equal(renameGroupToBoxInLine(line), line);
    });
}

for (const [label, writtenLine] of [
    ["New title", "  subgraph other [New title]"],
    ["Two (b)", '  subgraph other ["Two (b)"]'],
    ["", "  subgraph other"],
]) {
    test(`test_a_subgraph_title_edit_writes_the_line_for_the_title_${label}`, () => {
        const lines = source.split("\n");
        const titled = buildSubgraphTitledSource(lines, findSubgraph(lines, "other")!, label);
        assert.equal(titled, source.replace("  subgraph other", writtenLine));
    });
}

for (const [newName, error] of [
    ["", "error: node name cannot be empty"],
    ["my group", "error: node names cannot contain space"],
    // ["B_One", "error: B_One is already used"],
    // ["other", "error: other is already used"],
    ["other", "error: SG_other is already used"],
]) {
    test(`test_a_subgraph_id_is_refused_when_it_is_${newName}`, () => {
        assert.deepEqual(checkSubgraphId(parseEditorGraph(source).graph, "group", newName), { error });
    });
}

// for (const newId of ["group", "box_2"]) {
//     test(`test_a_subgraph_id_is_accepted_when_it_is_${newId}`, () => {
//         assert.deepEqual(checkSubgraphId(parseEditorGraph(source).graph, "group", newId), { fullId: newId });
//     });
// }
for (const newName of ["group", "box_2", "end", "B_One"]) {
    test(`test_a_subgraph_name_gets_the_SG_prefix_when_it_is_${newName}`, () => {
        assert.deepEqual(checkSubgraphId(parseEditorGraph(source).graph, "group", newName), { fullId: `SG_${newName}` });
    });
}
