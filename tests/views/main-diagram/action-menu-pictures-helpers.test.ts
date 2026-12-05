import { test } from "node:test";
import assert from "node:assert/strict";
import { MENU_ACTION_KEYS } from "./action-menu-pictures-helpers.ts";

test("test_menu_action_keys_are_not_empty", () => {
    // Scenario: the list of menu action keys has at least one key.
    assert.ok(MENU_ACTION_KEYS.length > 0);
});

test("test_menu_action_keys_are_unique", () => {
    // Scenario: no menu action key appears twice in the list.
    const uniqueKeys = new Set(MENU_ACTION_KEYS);
    assert.equal(uniqueKeys.size, MENU_ACTION_KEYS.length);
});

test("test_menu_action_keys_use_lowercase_words_joined_by_dashes", () => {
    // Scenario: every key is made of lowercase words joined by single dashes.
    for (const key of MENU_ACTION_KEYS) {
        assert.match(key, /^[a-z]+(-[a-z]+)*$/);
    }
});
