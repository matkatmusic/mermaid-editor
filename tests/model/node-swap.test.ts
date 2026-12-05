import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";
import { buildSourceWithNodesSwapped } from "../../source/model/source-edit-swap.ts";

function buildSwappedLines(lines: string[], firstId: string, secondId: string) {
    const { graph } = parseEditorGraph(lines.join("\n"));
    return buildSourceWithNodesSwapped(graph, firstId, secondId).split("\n");
}

function assertArrowJoiningTwoBlocksTurnsAroundInChain() {
    const swapped = buildSwappedLines(["flowchart TD", "  B_X --> B_A --> B_B --> B_Y"], "B_A", "B_B");
    assert.deepEqual(swapped, ["flowchart TD", "  B_X --> B_B --> B_A --> B_Y"]);
}

function assertUnjoinedBlocksTakeEachOthersArrows() {
    const swapped = buildSwappedLines(["flowchart TD", "  Q_P --> B_A", "  B_A --> B_X", "  Q_R --> B_B", "  B_B --> B_Y"], "B_A", "B_B");
    assert.deepEqual(swapped, ["flowchart TD", "  Q_P --> B_B", "  B_B --> B_X", "  Q_R --> B_A", "  B_A --> B_Y"]);
}

function assertDeclarationClassAndPropsLinesStayWithTheirIds() {
    const lines = ["flowchart TD", '  B_A["Alpha"]', '  B_B["Beta"]', "  classDef red fill:#f00", "  class B_A red", '%% ==props==: {"blockId":"B_A","level":2}'];
    assert.deepEqual(buildSwappedLines(lines, "B_A", "B_B"), lines);
}

function assertIdThatOnlyStartsWithSwappedIdStays() {
    const swapped = buildSwappedLines(["flowchart TD", "  B_A_2 --> B_A", "  B_B --> B_A_2"], "B_A", "B_B");
    assert.deepEqual(swapped, ["flowchart TD", "  B_A_2 --> B_B", "  B_A --> B_A_2"]);
}

function assertArrowTextStaysAlthoughItNamesSwappedBlock() {
    const swapped = buildSwappedLines(["flowchart TD", '  B_A -- "to B_B --> now" --> B_X', "  B_B -- B_A --> B_Y"], "B_A", "B_B");
    assert.deepEqual(swapped, ["flowchart TD", '  B_B -- "to B_B --> now" --> B_X', "  B_A -- B_A --> B_Y"]);
}

test("test_an_arrow_that_joins_the_two_blocks_turns_around_in_a_chain", assertArrowJoiningTwoBlocksTurnsAroundInChain);
test("test_each_of_two_blocks_that_are_not_joined_takes_the_arrows_of_the_other", assertUnjoinedBlocksTakeEachOthersArrows);
test("test_declaration_class_and_props_lines_stay_with_their_ids", assertDeclarationClassAndPropsLinesStayWithTheirIds);
test("test_an_id_that_only_starts_with_a_swapped_id_stays", assertIdThatOnlyStartsWithSwappedIdStays);
test("test_the_text_of_an_arrow_stays_although_it_names_a_swapped_block", assertArrowTextStaysAlthoughItNamesSwappedBlock);
