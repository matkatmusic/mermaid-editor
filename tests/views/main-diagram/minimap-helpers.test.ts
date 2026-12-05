import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { CHAIN_LENGTH, CHAIN_TEXT, countDrawnShapes, resetEditorWithClosedMinimap } from "./minimap-helpers.ts";

registerBrowserHooks(import.meta.url);

test("test_chain_text_has_one_block_line_per_step_and_one_arrow_between_steps", () => {
    // Count the block lines and the arrow lines of the chain text.
    const lines = CHAIN_TEXT.split("\n");
    let blockLineCount = 0;
    let arrowLineCount = 0;
    for (const line of lines) {
        const isBlockLine = line.includes('["Step ');
        const isArrowLine = line.includes(" --> ");
        if (isBlockLine) {
            blockLineCount += 1;
        }
        if (isArrowLine) {
            arrowLineCount += 1;
        }
    }
    assert.equal(blockLineCount, CHAIN_LENGTH);
    assert.equal(arrowLineCount, CHAIN_LENGTH - 1);
});

test("test_start_with_closed_minimap_draws_every_chain_block", async () => {
    // Start with the closed minimap, then count the drawn blocks.
    await resetEditorWithClosedMinimap();
    assert.equal(await countDrawnShapes("#diagram g.node"), CHAIN_LENGTH);
});
