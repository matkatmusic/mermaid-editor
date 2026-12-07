import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSource, loadSource, readHexagonSize, readSizeLine } from "./nodeResizeHexagonHelpers.ts";

async function assertReadSizeLineReturnsTheSizeLineOfTheBlock() {
    // Scenario: the source has a size line for Q_A only; reading Q_A returns that line.
    await loadSource(getSource());
    const sizeLine = await readSizeLine("Q_A");
    assert.equal(sizeLine, '%% ==props==: {"blockId":"Q_A","width":400,"height":120}');
}

async function assertReadSizeLineReturnsUndefinedForABlockWithoutASizeLine() {
    // Scenario: the source has no size line for B_START; reading B_START returns undefined.
    await loadSource(getSource());
    const sizeLine = await readSizeLine("B_START");
    assert.equal(sizeLine, undefined);
}

async function assertReadHexagonSizeReturnsTheOuterBoxOfTheStoredSize() {
    // Scenario: the stored size is 400 by 120; the drawn hexagon has about that outer box.
    await loadSource(getSource());
    const size =await readHexagonSize("Q_A");
    assert.ok(Math.abs(size.width - 400) < 1.5, JSON.stringify(size));
    assert.ok(Math.abs(size.height - 120) < 1.5, JSON.stringify(size));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_readSizeLine_returns_the_size_line_of_the_block", assertReadSizeLineReturnsTheSizeLineOfTheBlock);
    test("test_readSizeLine_returns_undefined_for_a_block_without_a_size_line", assertReadSizeLineReturnsUndefinedForABlockWithoutASizeLine);
    test("test_readHexagonSize_returns_the_outer_box_of_the_stored_size", assertReadHexagonSizeReturnsTheOuterBoxOfTheStoredSize);
}

if (import.meta.main) {
    main();
}
