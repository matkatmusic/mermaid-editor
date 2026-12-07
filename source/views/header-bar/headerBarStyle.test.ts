import { test } from "node:test";
import assert from "node:assert/strict";
import { getHeaderBarStyle } from "./header-bar-style.ts";

function assertHeaderBarStyleHasHeaderAndKeyHintRowRules() {
    // Scenario: the style text has a rule for the header and a rule for the key hint row.
    assert.ok(getHeaderBarStyle().includes("#header { position: relative;"));
    assert.ok(getHeaderBarStyle().includes("#keyHintRow {"));
}

test("test_headerBarStyle_styles_the_header_and_the_key_hint_row", assertHeaderBarStyleHasHeaderAndKeyHintRowRules);
