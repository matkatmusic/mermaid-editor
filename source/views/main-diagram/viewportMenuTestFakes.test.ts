import { test } from "bun:test";
import assert from "node:assert/strict";
import { makeFakeMenuClickEvent } from "./viewport-menu-test-fakes.ts";

function test_a_fake_menu_click_without_an_action_has_no_button(): void {
    assert.equal(makeFakeMenuClickEvent(null).target.closest(), null);
}

test("test_a_fake_menu_click_without_an_action_has_no_button", test_a_fake_menu_click_without_an_action_has_no_button);
