import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { ACTION_MENU_SOURCE, readSelectedIds, loadSourceIntoEditor } from "./action-menu-source-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_start_with_source_loads_the_blocks_with_nothing_selected", async () => {
    // Start with the menu source, then read the selected ids.
    await loadSourceIntoEditor(ACTION_MENU_SOURCE);
    assert.deepEqual(await readSelectedIds(), []);
});

test("test_read_selected_ids_returns_the_clicked_block", async () => {
    // Click the block B_ONE, then read the selected ids.
    await loadSourceIntoEditor(ACTION_MENU_SOURCE);
    await dispatchMouseClickOnNode("B_ONE");
    assert.deepEqual(await readSelectedIds(), ["B_ONE"]);
});
