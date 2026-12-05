import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVEL_SOURCE, SOURCE, assertFails, listPrintedIds, executePrintPathCli } from "./print-path-test-helpers.ts";

test("test_runCli_writes_the_source_into_a_file_the_cli_receives", () => {
    const result = executePrintPathCli(["--path", "0x00"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /flowchart LR/);
});

test("test_LEVEL_SOURCE_links_the_chain_and_loops_back_to_the_top", () => {
    assert.match(LEVEL_SOURCE, /B_ENTRY --> B_TOP/);
    assert.match(LEVEL_SOURCE, /B_TARGET --> B_AFTER/);
    assert.match(LEVEL_SOURCE, /B_AFTER --> B_TOP/);
    assert.match(LEVEL_SOURCE, /B_PLAIN\["B_PLAIN"\]/);
});

test("test_listPrintedIds_lists_the_sorted_ids_of_the_printed_diagram", () => {
    const printedIds = listPrintedIds(["--path", "0x00"]);
    assert.ok(printedIds.includes("B_START"));
    assert.deepEqual(printedIds, [...printedIds].sort());
});

test("test_assertFails_passes_when_the_cli_refuses_the_source", () => {
    assertFails(["--path", "0x00"], /./, "not a diagram");
});

test("test_SOURCE_has_both_choices", () => {
    assert.match(SOURCE, /Q_CHOICE_ASK_YES/);
    assert.match(SOURCE, /Q_CHOICE_ASK_NO/);
});
