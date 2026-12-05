import { test } from "node:test";
import assert from "node:assert/strict";

import { parseNoteLine } from "./node-note.ts";

function assert_parseNoteLineReadsTheBlockIdAndTheText(): void {
    assert.deepEqual(parseNoteLine('  %% ==note:[B_A]==: ask [again] later  '), { id: 'B_A', text: 'ask [again] later' });
}

function assert_parseNoteLineReturnsNothingForANoteLineWithoutABlockId(): void {
    assert.equal(parseNoteLine('%% ==note==: a'), null);
}

test("test_parse_note_line_reads_the_block_id_and_the_text", assert_parseNoteLineReadsTheBlockIdAndTheText);

test("test_parse_note_line_returns_nothing_for_a_note_line_without_a_block_id", assert_parseNoteLineReturnsNothingForANoteLineWithoutABlockId);

// Obsolete: the editor writes the note in the props line now.
// test("test_build_note_line_writes_the_format_the_parser_reads", () => {
//     assert.equal(buildNoteLine('B_A', 'a'), '%% ==note:[B_A]==: a');
// });
