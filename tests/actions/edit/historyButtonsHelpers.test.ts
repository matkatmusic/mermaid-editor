import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { openThreeBlocks, readBodyText, readIsBlockDrawn } from "./historyButtonsHelpers.ts";

async function assertOpenThreeBlocksDrawsBlocksAAndBAndC() {
    await openThreeBlocks();
    assert.equal(await readIsBlockDrawn("B_A"), true);
    assert.equal(await readIsBlockDrawn("B_B"), true);
    assert.equal(await readIsBlockDrawn("B_C"), true);
}

async function assertOpenThreeBlocksPutsTheThreeBlockSourceInTheDrawer() {
    await openThreeBlocks();
    assert.match(await readBodyText(), /B_A --> B_B\n\s*B_B --> B_C/);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_openThreeBlocks_draws_blocks_A_B_and_C", assertOpenThreeBlocksDrawsBlocksAAndBAndC);
    test("test_openThreeBlocks_puts_the_three_block_source_in_the_drawer", assertOpenThreeBlocksPutsTheThreeBlockSourceInTheDrawer);
}

if (import.meta.main) {
    main();
}
