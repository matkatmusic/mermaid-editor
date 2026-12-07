import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, selectEditorNode, setEditorSource, resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { isNodeInMainView, searchState, setSearchQuery } from "../../search-helpers.ts";

// A chain of 60 blocks is taller than the main view.
function buildTallSearchSource() {
    const lines = ["flowchart TD", '  B_N0["needle first"]'];
    for (let index = 1; index < 59; index++)
        lines.push(`  B_N${index}["step ${index}"]`);
    lines.push('  B_N59["needle last"]');
    for (let index = 0; index < 59; index++)
        lines.push(`  B_N${index} --> B_N${index + 1}`);
    return lines.join("\n");
}

async function setUpTallSearch() {
    await resetEditorFixture();
    await setEditorSource(buildTallSearchSource());
    await selectEditorNode(null);
    await setSearchQuery('');
    await setSearchQuery('needle');
    // Check: the search shows the first match, and the second match is off screen.
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await isNodeInMainView('B_N0'), true);
    assert.equal(await isNodeInMainView('B_N59'), false);
}

async function dispatchSearchButtonClickAndSettle(selector: string) {
    // await dispatchClickWithMouse(selector);
    // A later drawing can undo the scroll, so look only after the newest drawing is on the page.
    // await waitMilliseconds(1500);
    const dispatchClick = () => dispatchClickWithMouse(selector);
    await executeAndWaitForRender(dispatchClick);
    await waitForTwoFrames();
}

async function assertSearchNextButtonScrollsTheViewToTheCurrentMatch() {
    await setUpTallSearch();
    // Action: click > with the mouse.
    await dispatchSearchButtonClickAndSettle('#searchNextBtn');
    // Check: the second match is current and is on screen.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await isNodeInMainView('B_N59'), true);
    // Action: click > again, which goes back to the first match.
    await dispatchSearchButtonClickAndSettle('#searchNextBtn');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await isNodeInMainView('B_N0'), true);
}

async function assertSearchPreviousButtonScrollsTheViewToTheCurrentMatch() {
    await setUpTallSearch();
    // Action: click < with the mouse.
    await dispatchSearchButtonClickAndSettle('#searchPreviousBtn');
    // Check: the last match is current and is on screen.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await isNodeInMainView('B_N59'), true);
    // Action: click < again, which goes back to the first match.
    await dispatchSearchButtonClickAndSettle('#searchPreviousBtn');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await isNodeInMainView('B_N0'), true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_search_next_button_scrolls_the_view_to_the_current_match', assertSearchNextButtonScrollsTheViewToTheCurrentMatch);
    test('test_search_previous_button_scrolls_the_view_to_the_current_match', assertSearchPreviousButtonScrollsTheViewToTheCurrentMatch);
}

if (import.meta.main) {
    main();
}
