import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { getChainLength, buildChainText,countDrawnShapes, resetEditorWithClosedMinimap } from "./minimapHelpers.ts";

function countLinesThatInclude(lines: string[], marker: string): number {
    let lineCount = 0;
    for (const line of lines) {
        const lineIncludesMarker = line.includes(marker);
        if (lineIncludesMarker) {
            lineCount += 1;
        }
    }
    return lineCount;
}

function assertChainTextHasOneBlockLinePerStepAndOneArrowBetweenSteps() {
    // Count the block lines and the arrow lines of the chain text.
    const lines = buildChainText().split("\n");
    assert.equal(countLinesThatInclude(lines, '["Step '), getChainLength());
    assert.equal(countLinesThatInclude(lines, " --> "), getChainLength() - 1);
}

async function assertClosedMinimapDrawsEveryChainBlock() {
    // Start with the closed minimap, then count the drawn blocks.
    await resetEditorWithClosedMinimap();
    assert.equal(await countDrawnShapes("#diagram g.node"), getChainLength());
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_chain_text_has_one_block_line_per_step_and_one_arrow_between_steps", assertChainTextHasOneBlockLinePerStepAndOneArrowBetweenSteps);
    test("test_start_with_closed_minimap_draws_every_chain_block", assertClosedMinimapDrawsEveryChainBlock);
}

if (import.meta.main) {
    main();
}
