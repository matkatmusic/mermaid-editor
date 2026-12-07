import { test } from "node:test";
import assert from "node:assert/strict";
import { getDiagramText, listLinesWithout } from "./nodeRemovalHelpers.ts";

function test_listLinesWithout_drops_only_the_named_lines() {
    // Scenario: the diagram has lines. We name two of them.
    const droppedLines = ['  B_TOP["Top"]', '  B_END --> Q_ASK'];
    // The result holds every other line.
    const keptLines = listLinesWithout(...droppedLines);
    assert.equal(keptLines.length, getDiagramText().split('\n').length - 2);
    // The named lines are gone.
    assert.equal(keptLines.includes(droppedLines[0]), false);
    assert.equal(keptLines.includes(droppedLines[1]), false);
    // The first kept line is still the first line of the diagram.
    assert.equal(keptLines[0], 'flowchart TD');
}

function test_listLinesWithout_keeps_every_line_when_no_name_is_given() {
    assert.deepEqual(listLinesWithout(), getDiagramText().split('\n'));
}

test("test_listLinesWithout_drops_only_the_named_lines", test_listLinesWithout_drops_only_the_named_lines);
test("test_listLinesWithout_keeps_every_line_when_no_name_is_given", test_listLinesWithout_keeps_every_line_when_no_name_is_given);
