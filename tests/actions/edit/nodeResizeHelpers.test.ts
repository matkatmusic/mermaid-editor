import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSource, loadSource, readNodeSize, readSizeLine } from "./nodeResizeHelpers.ts";

async function assertReadSizeLineReturnsTheSizeLineOfANodeThatHasOne(): Promise<void> {
    // Load the source where B_START has a size line.
    await loadSource(getSource());
    // Read the size line of B_START and check it is the line from the source.
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":300,"height":100}');
}

async function assertReadSizeLineReturnsUndefinedForANodeWithoutASizeLine(): Promise<void> {
    // Load the source where B_END has no size line.
    await loadSource(getSource());
    // Read the size line of B_END and check there is none.
    assert.equal(await readSizeLine("B_END"), undefined);
}

async function assertReadNodeSizeReturnsTheSizeFromTheSizeLine(): Promise<void> {
    // Load the source where B_START is 300 wide and 100 high.
    await loadSource(getSource());
    // Read the drawn size of B_START and check it matches.
    assert.deepEqual(await readNodeSize("B_START"), { width: 300, height: 100 });
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_readSizeLine_returns_the_size_line_of_a_node_that_has_one", assertReadSizeLineReturnsTheSizeLineOfANodeThatHasOne);
    test("test_readSizeLine_returns_undefined_for_a_node_without_a_size_line", assertReadSizeLineReturnsUndefinedForANodeWithoutASizeLine);
    test("test_readNodeSize_returns_the_size_from_the_size_line", assertReadNodeSizeReturnsTheSizeFromTheSizeLine);
}

if (import.meta.main) {
    main();
}
