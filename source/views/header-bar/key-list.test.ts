import { test } from "node:test";
import assert from "node:assert/strict";
import { getKeyGroups } from "./key-list.ts";

function assertEveryKeyGroupHasATitleAndEveryKeyHasTwoTexts(): void {
    // Scenario: each group has a title, and each key is a pair of a key name and a description.
    const keyGroups = getKeyGroups();
    assert.ok(keyGroups.length > 0);
    for (const group of keyGroups) {
        assert.ok(group.title.length > 0);
        assert.ok(group.keys.length > 0);
        for (const key of group.keys) {
            assert.equal(key.length, 2);
            assert.ok(key[0].length > 0);
            assert.ok(key[1].length > 0);
        }
    }
}

test("test_getKeyGroups_returns_titled_groups_of_key_and_description_pairs", assertEveryKeyGroupHasATitleAndEveryKeyHasTwoTexts);
