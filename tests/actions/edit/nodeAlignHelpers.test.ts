import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { BODY, loadSource, readAlignLines, readTextGaps } from "./node-align-helpers.ts";

async function assertReadAlignLinesReturnsOnlyTheAlignLines() {
    // Scenario: the source has one align line among other lines; only the align line comes back.
    const alignLine = '%% ==props==: {"blockId":"B_START","alignment":"top","justification":"left"}';
    await loadSource(`${BODY}\n${alignLine}`);
    assert.deepEqual(await readAlignLines(), [alignLine]);
}

async function assertReadAlignLinesReturnsNothingWithoutAlignLines() {
    await loadSource(BODY);
    assert.deepEqual(await readAlignLines(), []);
}

async function assertReadTextGapsMeasuresLeftJustifiedTextInASizedBlock() {
    // Scenario: left-justified text in a 400 wide block has a small left gap and a large right gap.
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","alignment":"center","justification":"left","width":400,"height":120}`);
    const gaps = await readTextGaps("B_START");
    assert.ok(gaps.left < 40, JSON.stringify(gaps));
    assert.ok(gaps.right > 200, JSON.stringify(gaps));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_readAlignLines_returns_only_the_align_lines", assertReadAlignLinesReturnsOnlyTheAlignLines);
    test("test_readAlignLines_returns_nothing_without_align_lines", assertReadAlignLinesReturnsNothingWithoutAlignLines);
    test("test_readTextGaps_measures_left_justified_text_in_a_sized_block", assertReadTextGapsMeasuresLeftJustifiedTextInASizedBlock);
}

if (import.meta.main) {
    main();
}
