import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFontSizeOptions } from "./header-bar-font-size-options.ts";

function assertOnlySelectedSizeIsMarked(): void {
    // Scenario: one option for each size from 11 to 18; only the chosen size has "selected".
    const options = buildFontSizeOptions(14);
    assert.equal(options.match(/<option /g)!.length, 8);
    assert.ok(options.includes('<option value="14" selected>14</option>'));
    assert.equal(options.match(/ selected/g)!.length, 1);
}

test("test_buildFontSizeOptions_marks_only_the_selected_size", assertOnlySelectedSizeIsMarked);
