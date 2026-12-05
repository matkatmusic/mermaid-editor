import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { BODY, loadSource, MINIMUM_NODE_HEIGHT, MINIMUM_NODE_WIDTH, readNodeBox, readSourceLines } from "./node-size-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_minimum_node_size_is_the_text_area_plus_eight_pixels_of_padding", () => {
    // Scenario: the minimum node width and height match the measured text area plus padding.
    assert.equal(MINIMUM_NODE_WIDTH, 209.77 + 8);
    assert.equal(MINIMUM_NODE_HEIGHT, 48 + 8);
});

test("test_load_source_puts_the_source_in_the_editor", async () => {
    // Scenario: after loadSource(BODY), the editor holds exactly the lines of BODY.
    await loadSource(BODY);
    assert.deepEqual(await readSourceLines(), BODY.split("\n"));
});

test("test_read_node_box_returns_the_size_of_a_sized_node", async () => {
    // Scenario: a size line of 400 by 120 makes readNodeBox report about 400 by 120.
    await loadSource(`${BODY}\n%% ==props==: {"blockId":"B_START","width":400,"height":120}`);
    const box = await readNodeBox("B_START");
    assert.ok(Math.abs(box.width - 400) < 1, JSON.stringify(box));
    assert.ok(Math.abs(box.height - 120) < 1, JSON.stringify(box));
});
