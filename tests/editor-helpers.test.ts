import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";
import { findNodeLineIndex, getNodeIds, openEditorDrawer, resetEditorFixture, setEditorSource, stopTypingBurst, writeFixtureOnDisk } from "./editor-helpers.ts";
import { EDITOR_FIXTURE_NAME } from "./fixtures.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_NODE_SOURCE = "flowchart TD\n  B_ONE[One]\n  B_TWO[Two]\n  B_ONE --> B_TWO";

test("test_openEditorDrawer_leaves_the_drawer_open", async () => {
    // Step: the drawer is open after the hook, so a second call keeps it open.
    await openEditorDrawer();
    const drawerClosed = await executeExpression<boolean>("document.getElementById('drawer').classList.contains('closed')");
    assert.equal(drawerClosed, false);
});

test("test_setEditorSource_puts_the_text_in_the_code_box", async () => {
    // Step: set two nodes, then read the code box text.
    await resetEditorFixture();
    await setEditorSource(TWO_NODE_SOURCE);
    const codeBoxText = await executeExpression<string>("codeBox.value");
    assert.equal(codeBoxText, TWO_NODE_SOURCE);
});

test("test_getNodeIds_returns_the_sorted_ids_of_the_drawn_nodes", async () => {
    // Step: set two nodes, then ask for the ids on the phone diagram.
    await resetEditorFixture();
    await setEditorSource(TWO_NODE_SOURCE);
    const nodeIds = await getNodeIds();
    assert.deepEqual(nodeIds, [...nodeIds].sort());
    assert.ok(nodeIds.length > 0);
});

test("test_writeFixtureOnDisk_waits_for_the_page_save_that_is_in_flight", async () => {
    await resetEditorFixture();
    // Step: start a save in the page and do not wait for it.
    await executeExpression(`window.isOldSaveEnded = false; fetch('/api/diagrams/${EDITOR_FIXTURE_NAME}', { method: 'PUT', body: 'flowchart TD' }).then(() => window.isOldSaveEnded = true); true`);
    await writeFixtureOnDisk(TWO_NODE_SOURCE);
    // Step: the old save ended before the write, so it cannot write over the new text.
    assert.equal(await executeExpression("window.isOldSaveEnded"), true);
});

test("test_writeFixtureOnDisk_stops_the_watch_of_the_old_page_text", async () => {
    await resetEditorFixture();
    // Step: unsaved text and a live watch make the page ask a question that blocks it.
    await writeFixtureOnDisk(TWO_NODE_SOURCE);
    assert.equal(await executeExpression("state.watcher"), null);
});

test("test_findNodeLineIndex_returns_the_line_of_the_node_declaration", async () => {
    // Step: set two nodes. The declaration of B_TWO is on line 2, not on the arrow line.
    await resetEditorFixture();
    await setEditorSource(TWO_NODE_SOURCE);
    assert.equal(await findNodeLineIndex("B_TWO"), 2);
});

test("test_stopTypingBurst_clears_the_typing_timer", async () => {
    // Step: a typed input leaves a timer. After the call the timer is undefined.
    await resetEditorFixture();
    await executeExpression("typingBurstTimer = setTimeout(() => {}, 60000); true");
    await stopTypingBurst();
    const timerType = await executeExpression<string>("typeof typingBurstTimer");
    assert.equal(timerType, "undefined");
});
