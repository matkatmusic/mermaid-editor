import { test } from "node:test";
import assert from "node:assert/strict";
import { filterToFunctions } from "./function-routing.ts";
import { parseEditorEdgeLine } from "./editor-parse.ts";

const SOURCE = [
    "flowchart TD",
    '  B_CALLER["caller(a --> b)"]',
    '  B_CALLEE["callee()"]',
    "  B_CALLER --> B_CALLEE",
].join("\n");

test("test_an_arrow_inside_a_block_text_is_not_an_arrow_of_the_diagram", () => {
    assert.equal(parseEditorEdgeLine('  B_CALLER["caller(a --> b)"]'), null);
});
test("test_an_arrow_line_keeps_its_arrow_label", () => {
    assert.deepEqual(parseEditorEdgeLine('Q_ASK -- "a --> yes" --> B_END'), [{ fromToken: "Q_ASK", label: "a --> yes", toToken: "B_END" }]);
});
for (const line of ["B_ONE-- go -->B_TWO", "B_ONE -->|go| B_TWO", 'B_ONE-->|"go"|B_TWO']) {
    test(`test_the_editor_reads_the_label_and_both_ends_of_the_line_${line}`, () => {
        assert.deepEqual(parseEditorEdgeLine(line), [{ fromToken: "B_ONE", label: "go", toToken: "B_TWO" }]);
    });
}
test("test_the_functions_only_view_keeps_a_function_block_whose_text_holds_an_arrow", () => {
    assert.equal(filterToFunctions(SOURCE), SOURCE);
});
