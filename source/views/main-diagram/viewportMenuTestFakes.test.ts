import { test } from "bun:test";
import assert from "node:assert/strict";
import { createFakeMenuClickEvent } from "./viewportMenuTestFakes.ts";

function assertFakeMenuClickWithoutActionHasNoButton(): void {
    assert.equal(createFakeMenuClickEvent(null).target.closest(), null);
}

test("test_a_fake_menu_click_without_an_action_has_no_button", assertFakeMenuClickWithoutActionHasNoButton);
