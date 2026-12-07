import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { getBody, loadSource, getMinimumNodeHeight, getMinimumNodeWidth, readNodeBox, readSourceLines } from "./nodeSizeHelpers.ts";

function assertMinimumNodeSizeIsTheTextAreaPlusEightPixelsOfPadding() {
    // Scenario: the minimum node width and height match the measured text area plus padding.
    assert.equal(getMinimumNodeWidth(), 209.77 + 8);
    assert.equal(getMinimumNodeHeight(), 48 + 8);
}

async function assertLoadSourcePutsTheSourceInTheEditor() {
    // Scenario: after loadSource(BODY), the editor holds exactly the lines of BODY.
    await loadSource(getBody());
    assert.deepEqual(await readSourceLines(), getBody().split("\n"));
}

async function assertReadNodeBoxReturnsTheSizeOfASizedNode() {
    // Scenario: a size line of 400 by 120 makes readNodeBox report about 400 by 120.
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"B_START","width":400,"height":120}`);
    const box = await readNodeBox("B_START");
    assert.ok(Math.abs(box.width - 400) < 1, JSON.stringify(box));
    assert.ok(Math.abs(box.height - 120) < 1, JSON.stringify(box));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_minimum_node_size_is_the_text_area_plus_eight_pixels_of_padding", assertMinimumNodeSizeIsTheTextAreaPlusEightPixelsOfPadding);
    test("test_load_source_puts_the_source_in_the_editor", assertLoadSourcePutsTheSourceInTheEditor);
    test("test_read_node_box_returns_the_size_of_a_sized_node", assertReadNodeBoxReturnsTheSizeOfASizedNode);
}

if (import.meta.main) {
    main();
}
