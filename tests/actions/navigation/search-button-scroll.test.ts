import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, selectEditorNode, setEditorSource, resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { nodeIsInMainView, searchState, typeSearch } from "../../search-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// A chain of 60 blocks is much taller than the main view, so the first and the last block are never on screen together.
function buildTallSearchSource() {
    const lines = ["flowchart TD", '  B_N0["needle first"]'];
    for (let index = 1; index < 59; index++)
        lines.push(`  B_N${index}["step ${index}"]`);
    lines.push('  B_N59["needle last"]');
    for (let index = 0; index < 59; index++)
        lines.push(`  B_N${index} --> B_N${index + 1}`);
    return lines.join("\n");
}

async function startTallSearch() {
    await resetEditorFixture();
    await setEditorSource(buildTallSearchSource());
    await selectEditorNode(null);
    await typeSearch('');
    await typeSearch('needle');
    // Check: the search shows the first match, and the second match is off screen.
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await nodeIsInMainView('B_N0'), true);
    assert.equal(await nodeIsInMainView('B_N59'), false);
}

async function clickSearchButtonAndSettle(selector: string) {
    // await dispatchClickWithMouse(selector);
    // A later drawing can undo the scroll, so look only after the newest drawing is on the page.
    // await waitMilliseconds(1500);
    await executeAndWaitForRender(() => dispatchClickWithMouse(selector));
    await waitForTwoFrames();
}

test('test_search_next_button_scrolls_the_view_to_the_current_match', async () => {
    await startTallSearch();
    // Action: click > with the mouse.
    await clickSearchButtonAndSettle('#searchNextBtn');
    // Check: the second match is current and is on screen.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await nodeIsInMainView('B_N59'), true);
    // Action: click > again, which goes back to the first match.
    await clickSearchButtonAndSettle('#searchNextBtn');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await nodeIsInMainView('B_N0'), true);
});

test('test_search_previous_button_scrolls_the_view_to_the_current_match', async () => {
    await startTallSearch();
    // Action: click < with the mouse.
    await clickSearchButtonAndSettle('#searchPreviousBtn');
    // Check: the last match is current and is on screen.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await nodeIsInMainView('B_N59'), true);
    // Action: click < again, which goes back to the first match.
    await clickSearchButtonAndSettle('#searchPreviousBtn');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await nodeIsInMainView('B_N0'), true);
});
