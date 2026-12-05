import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "../../source/model/editor-graph-parse.ts";
import { buildStaticInsertedAfterSource } from "../../source/model/source-edit-insert-after.ts";

// Only a choice (or a decision) can lead to two blocks: a block must lead to one node.
function getDeclarations(): string[] {
    return ["flowchart TD", '  Q_PICK{"Pick"}', '  Q_CHOICE_PICK_A["A"]', '  B_C["C"]', '  B_D["D"]'];
}

function parseLines(lines: string[]) {
    return parseEditorGraph(lines.join("\n")).graph;
}

function test_insert_static_after_a_choice_with_two_blocks_below_hangs_both_below_the_new_block() {
    const declarations = getDeclarations();
    const lines = [...declarations, "  Q_PICK --> Q_CHOICE_PICK_A", "  Q_CHOICE_PICK_A --> B_C", "  Q_CHOICE_PICK_A --> B_D"];
    const source = buildStaticInsertedAfterSource(parseLines(lines), "Q_CHOICE_PICK_A");
    assert.deepEqual(source.split("\n"), [
        ...declarations, "  Q_PICK --> Q_CHOICE_PICK_A",
        "  Q_CHOICE_PICK_A --> B_NEW_1", '  B_NEW_1["New static block"]', "  B_NEW_1 --> B_C", "  B_NEW_1 --> B_D",
    ]);
}

function test_insert_static_after_keeps_the_text_of_each_arrow_that_moves_below_the_new_block() {
    const declarations = getDeclarations();
    const lines = [...declarations, "  Q_PICK --> Q_CHOICE_PICK_A", '  Q_CHOICE_PICK_A -- "later" --> B_C', "  Q_CHOICE_PICK_A --> B_D"];
    const source = buildStaticInsertedAfterSource(parseLines(lines), "Q_CHOICE_PICK_A");
    assert.deepEqual(source.split("\n"), [
        ...declarations, "  Q_PICK --> Q_CHOICE_PICK_A",
        "  Q_CHOICE_PICK_A --> B_NEW_1", '  B_NEW_1["New static block"]', '  B_NEW_1 -- "later" --> B_C', "  B_NEW_1 --> B_D",
    ]);
}

function test_insert_static_after_a_choice_in_a_chained_line_keeps_the_rest_of_the_chain() {
    const declarations = getDeclarations();
    const lines = [...declarations, "  Q_PICK --> Q_CHOICE_PICK_A --> B_C", "  Q_CHOICE_PICK_A --> B_D"];
    const source = buildStaticInsertedAfterSource(parseLines(lines), "Q_CHOICE_PICK_A");
    assert.deepEqual(source.split("\n"), [
        ...declarations, "  Q_PICK --> Q_CHOICE_PICK_A",
        "  Q_CHOICE_PICK_A --> B_NEW_1", '  B_NEW_1["New static block"]', "  B_NEW_1 --> B_C", "  B_NEW_1 --> B_D",
    ]);
}

test("test_insert_static_after_a_choice_with_two_blocks_below_hangs_both_below_the_new_block", test_insert_static_after_a_choice_with_two_blocks_below_hangs_both_below_the_new_block);
test("test_insert_static_after_keeps_the_text_of_each_arrow_that_moves_below_the_new_block", test_insert_static_after_keeps_the_text_of_each_arrow_that_moves_below_the_new_block);
test("test_insert_static_after_a_choice_in_a_chained_line_keeps_the_rest_of_the_chain", test_insert_static_after_a_choice_in_a_chained_line_keeps_the_rest_of_the_chain);
