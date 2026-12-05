import { test } from "node:test";
import assert from "node:assert/strict";
import { buildKeyTableRows } from "./header-bar-key-table-rows.ts";
import { getKeyGroups } from "./key-list.ts";

function assertKeyTableRowsHaveOneHeaderPerGroupAndOneRowPerKey(): void {
    // Scenario: the table holds a title row for each group and a row for each key of each group.
    const rows = buildKeyTableRows();
    assert.equal(rows.match(/<th /g)!.length, getKeyGroups().length);
    let keyCount = 0;
    for (const group of getKeyGroups()) {
        keyCount += group.keys.length;
    }
    assert.equal(rows.match(/<td>/g)!.length, keyCount * 2);
}

test("test_buildKeyTableRows_has_one_header_row_for_each_key_group_and_one_row_for_each_key", assertKeyTableRowsHaveOneHeaderPerGroupAndOneRowPerKey);
