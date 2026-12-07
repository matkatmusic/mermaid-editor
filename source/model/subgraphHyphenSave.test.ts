import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editorGraphParse.ts";
import { validateSubgraphId } from "./node-name.ts";
import { buildSubgraphRenamedSource } from "./subgraphRename.ts";
import { buildSubgraphPrefixedSource, findSubgraphPrefixRenames } from "./subgraphPrefix.ts";
import { parseRoutingGraph } from "./function-routing-parse.ts";

function buildPrefixedText(text: string) {
    return buildSubgraphPrefixedSource(text, findSubgraphPrefixRenames(text.split("\n")));
}

function buildHyphenDiagram(subgraphLine: string, id: string) {
    return `flowchart TD
  B_Start["Start"]
  ${subgraphLine}
    B_One["One"]
  end
  B_Start --> ${id}
  ${id}-->B_Start
  ${id}---B_One
  B_One-.->${id}
  style ${id} stroke:#ff0000
  classDef Question fill:#79d4fb,stroke:#000000
  class ${id} Question`;
}

function assertSaveRenamesEveryReference(subgraphLine: string, savedLine: string) {
    assert.equal(buildPrefixedText(buildHyphenDiagram(subgraphLine, "my-group")), buildHyphenDiagram(savedLine, "SG_my-group"));
}

function assertEditorFindsNoProblemAfterSave(savedLine: string) {
    assert.deepEqual(parseEditorGraph(buildHyphenDiagram(savedLine, "SG_my-group")).problems, []);
}

function assertSaveKeepsLineWithNoEditorId(subgraphLine: string) {
    const text = `flowchart TD\n  ${subgraphLine}\n    B_One["One"]\n  end`;
    assert.equal(buildPrefixedText(text), text);
}

function assertSaveAddsPrefixAfterSemicolon() {
    assert.equal(buildPrefixedText("flowchart TD\n  subgraph one;\n  end"), "flowchart TD\n  subgraph SG_one [one]\n  end");
}

function assertRenameKeepsLongerHyphenId() {
    const text = "flowchart TD\n  subgraph group\n  end\n  subgraph my-group\n  end\n  my-group --> group-two\n  style group-two stroke:#ff0000";
    const expected = text.replace("subgraph group\n", "subgraph box\n");
    assert.equal(buildSubgraphRenamedSource(parseEditorGraph(text).graph, "group", "box"), expected);
}

function assertUnchangedHyphenNameIsAccepted() {
    const { graph } = parseEditorGraph("flowchart TD\n  subgraph SG_my-group\n  end");
    assert.deepEqual(validateSubgraphId(graph, "SG_my-group", "my-group"), { fullId: "SG_my-group" });
}

function assertFunctionsOnlySkipsHyphenIdArrows() {
    const text = buildHyphenDiagram("subgraph SG_my-group", "SG_my-group");
    assert.deepEqual(parseRoutingGraph(text).edges, []);
}

test("test_a_save_renames_every_reference_of_the_line_subgraph my-group", assertSaveRenamesEveryReference.bind(null, "subgraph my-group", "subgraph SG_my-group [my-group]"));
test("test_the_editor_finds_no_problem_after_a_save_of_the_line_subgraph my-group", assertEditorFindsNoProblemAfterSave.bind(null, "subgraph SG_my-group [my-group]"));
test("test_a_save_renames_every_reference_of_the_line_subgraph my-group [T]", assertSaveRenamesEveryReference.bind(null, "subgraph my-group [T]", "subgraph SG_my-group [T]"));
test("test_the_editor_finds_no_problem_after_a_save_of_the_line_subgraph my-group [T]", assertEditorFindsNoProblemAfterSave.bind(null, "subgraph SG_my-group [T]"));

test("test_a_save_does_not_change_a_line_with_no_editor_id_subgraph My Title", assertSaveKeepsLineWithNoEditorId.bind(null, "subgraph My Title"));
test('test_a_save_does_not_change_a_line_with_no_editor_id_subgraph "Title"', assertSaveKeepsLineWithNoEditorId.bind(null, 'subgraph "Title"'));
test('test_a_save_does_not_change_a_line_with_no_editor_id_subgraph "My Title"', assertSaveKeepsLineWithNoEditorId.bind(null, 'subgraph "My Title"'));
test("test_a_save_does_not_change_a_line_with_no_editor_id_subgraph My Title [T]", assertSaveKeepsLineWithNoEditorId.bind(null, "subgraph My Title [T]"));
test("test_a_save_does_not_change_a_line_with_no_editor_id_subgraph a.b", assertSaveKeepsLineWithNoEditorId.bind(null, "subgraph a.b"));

test("test_a_save_prefixes_a_subgraph_line_that_ends_with_a_semicolon", assertSaveAddsPrefixAfterSemicolon);
test("test_a_subgraph_rename_keeps_a_longer_id_with_a_hyphen", assertRenameKeepsLongerHyphenId);
test("test_an_unchanged_subgraph_name_with_a_hyphen_is_accepted", assertUnchangedHyphenNameIsAccepted);
test("test_functions_only_skips_the_arrows_of_a_subgraph_id_with_a_hyphen", assertFunctionsOnlySkipsHyphenIdArrows);
