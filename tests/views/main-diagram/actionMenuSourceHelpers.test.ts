import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";
import { getActionMenuSource, readSelectedIds, loadSourceIntoEditor } from "./actionMenuSourceHelpers.ts";

async function assertStartWithSourceLoadsTheBlocksWithNothingSelected() {
    // Start with the menu source, then read the selected ids.
    await loadSourceIntoEditor(getActionMenuSource());
    assert.deepEqual(await readSelectedIds(), []);
}

async function assertReadSelectedIdsReturnsTheClickedBlock() {
    // Click the block B_ONE, then read the selected ids.
    await loadSourceIntoEditor(getActionMenuSource());
    await dispatchMouseClickOnNode("B_ONE");
    assert.deepEqual(await readSelectedIds(), ["B_ONE"]);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_start_with_source_loads_the_blocks_with_nothing_selected", assertStartWithSourceLoadsTheBlocksWithNothingSelected);
    test("test_read_selected_ids_returns_the_clicked_block", assertReadSelectedIdsReturnsTheClickedBlock);
}

if (import.meta.main) {
    main();
}
