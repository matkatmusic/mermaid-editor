import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildSubgraphRenamedSource } from "./subgraph-rename.ts";

function renameGroupToBoxInLine(line: string) {
    const lines = `flowchart TD\n  subgraph group\n  end\n${line}`;
    const parsedGraph = parseEditorGraph(lines).graph;
    const renamedSource = buildSubgraphRenamedSource(parsedGraph, "group", "box");
    const renamedSourceLines = renamedSource.split("\n");
    const linesAfterSubgraph = renamedSourceLines.slice(3);
    return linesAfterSubgraph.join("\n");
}

// Mermaid 12 link forms. The word "group" inside a link text is not an arrow end.
function getLinkForms() {
    return [
        "-->", "---", "---->", "-.->", "-.-", "-..->", "==>", "===", "~~~", "--o", "--x", "<-->", "o--o", "x==x", "<-.->",
        "-- group -->", "--group-->", "-- group ---", "-->|group|", "---|group|", '-- "to group" -->',
        "-. group .->", "-. group .-", "== group ==>", "== group ===", "-.->|group|", "==>|group|", "~~~|group|",
    ];
}

function getLinesWithExpectedRename() {
    return [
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
    ];
}

function getLinesThatStayTheSame() {
    return [
        "  %% group --> group",
        "  my_group --- group_2",
        "  B_One:::group --> B_Other",
        "  B_One group@--> B_Other",
        "  subgraph other [group --- group]",
        "  classDef group fill:#ff0000",
        '  B_One["The group"]',
    ];
}

function registerLinkFormTests() {
    for (const link of getLinkForms()) {
        function assertBothEndsOfLinkAreRenamed() {
            assert.equal(renameGroupToBoxInLine(`  group ${link} B_Other`), `  box ${link} B_Other`);
            assert.equal(renameGroupToBoxInLine(`  B_Other ${link} group`), `  B_Other ${link} box`);
        }
        test(`test_a_subgraph_rename_changes_both_ends_of_the_link_${link}`, assertBothEndsOfLinkAreRenamed);
    }
}

function registerRenamedLineTests() {
    for (const [line, expected] of getLinesWithExpectedRename()) {
        function assertLineIsRenamed() {
            assert.equal(renameGroupToBoxInLine(line), expected);
        }
        test(`test_a_subgraph_rename_changes_the_ends_in_the_line_${line}`, assertLineIsRenamed);
    }
}

function registerKeptLineTests() {
    for (const line of getLinesThatStayTheSame()) {
        function assertLineIsKept() {
            assert.equal(renameGroupToBoxInLine(line), line);
        }
        test(`test_a_subgraph_rename_keeps_the_line_${line}`, assertLineIsKept);
    }
}

describe("link forms", registerLinkFormTests);
describe("renamed lines", registerRenamedLineTests);
describe("kept lines", registerKeptLineTests);
