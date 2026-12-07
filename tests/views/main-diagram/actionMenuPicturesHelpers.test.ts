import { test } from "node:test";
import assert from "node:assert/strict";
import { getMenuActionKeys } from "./actionMenuPicturesHelpers.ts";

function assertMenuActionKeysAreNotEmpty() {
    // Scenario: the list of menu action keys has at least one key.
    assert.ok(getMenuActionKeys().length > 0);
}

function assertMenuActionKeysAreUnique() {
    // Scenario: no menu action key appears twice in the list.
    const uniqueKeys = new Set(getMenuActionKeys());
    assert.equal(uniqueKeys.size, getMenuActionKeys().length);
}

function assertMenuActionKeysUseLowercaseWordsJoinedByDashes() {
    // Scenario: every key is made of lowercase words joined by single dashes.
    for (const key of getMenuActionKeys()) {
        assert.match(key, /^[a-z]+(-[a-z]+)*$/);
    }
}

test("test_menu_action_keys_are_not_empty", assertMenuActionKeysAreNotEmpty);
test("test_menu_action_keys_are_unique", assertMenuActionKeysAreUnique);
test("test_menu_action_keys_use_lowercase_words_joined_by_dashes", assertMenuActionKeysUseLowercaseWordsJoinedByDashes);
