import { test } from "node:test";
import assert from "node:assert/strict";
import { getLevelSource, getSource, assertFails, listPrintedIds, executePrintPathCli } from "./printPathTestHelpers.ts";

function assertCliWritesTheSourceIntoAFileItReceives() {
    const result = executePrintPathCli(["--path", "0x00"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /flowchart LR/);
}
test("test_runCli_writes_the_source_into_a_file_the_cli_receives", assertCliWritesTheSourceIntoAFileItReceives);

function assertLevelSourceLinksTheChainAndLoopsBackToTheTop() {
    const levelSource = getLevelSource();
    assert.match(levelSource, /B_ENTRY --> B_TOP/);
    assert.match(levelSource, /B_TARGET --> B_AFTER/);
    assert.match(levelSource, /B_AFTER --> B_TOP/);
    assert.match(levelSource, /B_PLAIN\["B_PLAIN"\]/);
}
test("test_getLevelSource_links_the_chain_and_loops_back_to_the_top", assertLevelSourceLinksTheChainAndLoopsBackToTheTop);

function assertListPrintedIdsListsTheSortedIdsOfThePrintedDiagram() {
    const printedIds = listPrintedIds(["--path", "0x00"]);
    assert.ok(printedIds.includes("B_START"));
    assert.deepEqual(printedIds, [...printedIds].sort());
}
test("test_listPrintedIds_lists_the_sorted_ids_of_the_printed_diagram", assertListPrintedIdsListsTheSortedIdsOfThePrintedDiagram);

function assertAssertFailsPassesWhenTheCliRefusesTheSource() {
    assertFails(["--path", "0x00"], /./, "not a diagram");
}
test("test_assertFails_passes_when_the_cli_refuses_the_source", assertAssertFailsPassesWhenTheCliRefusesTheSource);

function assertSourceHasBothChoices() {
    const source = getSource();
    assert.match(source, /Q_CHOICE_ASK_YES/);
    assert.match(source, /Q_CHOICE_ASK_NO/);
}
test("test_getSource_has_both_choices", assertSourceHasBothChoices);
