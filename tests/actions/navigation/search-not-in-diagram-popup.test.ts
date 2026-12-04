// import { test } from "node:test";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, selectEditorNode, setEditorSource, resetEditorFixture } from "../../editor-helpers.ts";
// import { PATH_VIEW_SOURCE, clickButtonWithMouse, dispatchClickWithMouse } from "../../path-view-helpers.ts";
import { FILTERED_ROUTE_VIEW_SOURCE, FilteredRouteViewChoice, chooseFilteredRouteView, dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { nodeIsInMainView, searchState, typeSearch } from "../../search-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// "hidden" is only in comment lines. "mixed" is in a comment line first, then in a drawn block. "information" is first in a class line.
const POPUP_SOURCE = [
    'flowchart TD',
    '  %% hidden one',
    '  %% hidden two',
    '  %% mixed comment',
    '  B_A["mixed block"]',
    '  class B_A information',
    '  classDef information fill:#ffffff,stroke:#000000',
].join("\n");

// A chain of 60 blocks is much taller than the main view. Line 2 and the last line name the last block, which is off screen.
const TALL_COMMENT_SOURCE = [
    'flowchart TD',
    '  %% B_N0 --> B_N59',
    ...Array.from({ length: 60 }, (_, index) => `  B_N${index}["step ${index}"]`),
    ...Array.from({ length: 59 }, (_, index) => `  B_N${index} --> B_N${index + 1}`),
    '  %% ==props==: {"blockId":"B_N59","note":"noteword"}',
].join("\n");

// The undeclared ids on the arrow line are a parse error.
const PARSE_ERROR_SOURCE = [
    'flowchart TD',
    '  %% hidden one',
    '  B_A --> B_B',
].join("\n");

async function startPopupSearch(query: string, source: string = POPUP_SOURCE) {
    await resetEditorFixture();
    await setEditorSource(source);
    await selectEditorNode(null);
    await typeSearch('');
    await typeSearch(query);
}

// The Yes filtered route view hides the block with the text "No block".
async function startFilteredRouteViewSearch(query: string) {
    await resetEditorFixture();
    await setEditorSource(FILTERED_ROUTE_VIEW_SOURCE);
    // await clickButtonWithMouse('#onePathViewBtn');
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await typeSearch('');
    await typeSearch(query);
}

async function popupIsVisible() {
    return executeExpression<boolean>(`Boolean(document.getElementById('notInDiagramPopup')?.checkVisibility())`);
}

async function readPopupText() {
    return executeExpression<string>(`document.getElementById('notInDiagramPopup').textContent`);
}

test('test_search_comment_line_match_shows_the_popup_in_the_diagram_view_centre', async () => {
    // Action: search a word that is only in comment lines.
    await startPopupSearch('hidden one');
    // Check: the popup shows with its text.
    assert.equal(await popupIsVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: comment');
    // Check: the popup centre is the centre of the visible diagram area.
    const distance = await executeExpression<number>(`(() => {
      const pane = document.getElementById('output').getBoundingClientRect();
      const popup = document.getElementById('notInDiagramPopup').getBoundingClientRect();
      const x = (popup.left + popup.right) / 2 - (pane.left + pane.right) / 2;
      const y = (popup.top + popup.bottom) / 2 - (pane.top + pane.bottom) / 2;
      return Math.hypot(x, y);
    })()`);
    assert.ok(distance < 3, `distance ${distance}`);
    // Check: the popup flashes with the pulse of the phone block.
    assert.equal(await executeExpression<string>(`document.getElementById('notInDiagramPopup').getAnimations().map((animation) => animation.animationName).join()`), 'phone-clicked-pulse');
});

async function readViewScroll() {
    return executeExpression<string>(`[document.getElementById('output').scrollLeft, document.getElementById('output').scrollTop].join()`);
}

test('test_search_comment_arrow_line_match_does_not_move_to_the_drawn_block', async () => {
    // Action: load the diagram, and note where the view is.
    await startPopupSearch('', TALL_COMMENT_SOURCE);
    const scrollBefore = await readViewScroll();
    // Action: search a block name whose first match is in a comment arrow line.
    await typeSearch('B_N59');
    // A later drawing can scroll the view, so look only after the page is quiet.
    await waitMilliseconds(1500);
    // Check: the popup names the comment.
    assert.equal(await popupIsVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: comment');
    // Check: the view did not move and the drawn block is not selected.
    assert.equal(await readViewScroll(), scrollBefore);
    assert.equal(await nodeIsInMainView('B_N59'), false);
    assert.equal((await searchState()).selected, '');
});

test('test_search_props_line_match_moves_to_its_block_with_no_popup', async () => {
    // Action: search a word that is only in the props line of the last block.
    await startPopupSearch('noteword', TALL_COMMENT_SOURCE);
    // Check: the block is selected and on screen, and there is no popup.
    assert.equal(await nodeIsInMainView('B_N59'), true);
    assert.notEqual((await searchState()).selected, '');
    assert.equal(await popupIsVisible(), false);
});

test('test_search_class_line_match_shows_the_class_line_reason', async () => {
    // Action: search a word whose first match is in a class line.
    await startPopupSearch('information');
    // Check: the popup names the class line.
    assert.equal(await popupIsVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: class line');
});

// A test clock: the page records each 3 second timer, and ends it after 0.5 seconds.
async function shortenPopupTimer() {
    await executeExpression(`(() => {
        window.realSetTimeout = window.setTimeout;
        window.popupDelays = [];
        window.setTimeout = (callback, delay, ...callbackArguments) => {
            if (delay !== 3000)
                return window.realSetTimeout(callback, delay, ...callbackArguments);
            window.popupDelays.push(delay);
            return window.realSetTimeout(callback, 500, ...callbackArguments);
        };
    })()`);
}

afterEach(async () => {
    await executeExpression("if (window.realSetTimeout) { window.setTimeout = window.realSetTimeout; window.realSetTimeout = null; }");
});

async function waitForHiddenPopup() {
    await waitForExpression(`document.getElementById('notInDiagramPopup').hidden`);
}

test('test_search_popup_is_hidden_after_3_seconds', async () => {
    // Action: show the popup.
    await shortenPopupTimer();
    await startPopupSearch('hidden one');
    assert.equal(await popupIsVisible(), true);
    // Check: the popup has a 3 second timer, and is gone when the timer ends.
    assert.deepEqual(await executeExpression("window.popupDelays"), [3000]);
    // await waitMilliseconds(3500);
    await waitForHiddenPopup();
    assert.equal(await popupIsVisible(), false);
});

test('test_search_move_to_a_drawn_block_hides_the_popup', async () => {
    // Action: show the popup on the comment match.
    await startPopupSearch('mixed');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await popupIsVisible(), true);
    // Action: click > to go to the match in the drawn block.
    await dispatchClickWithMouse('#searchNextBtn');
    // Check: the popup is gone at once.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await popupIsVisible(), false);
});

test('test_search_move_to_another_undrawn_match_starts_the_3_seconds_again', async () => {
    // Action: show the popup on the first comment match.
    await startPopupSearch('hidden');
    assert.equal(await popupIsVisible(), true);
    // Action: after 2 seconds, click > to go to the second comment match.
    await waitMilliseconds(2000);
    await dispatchClickWithMouse('#searchNextBtn');
    assert.equal((await searchState()).counter, '2 / 2');
    // Check: the pulse starts again.
    const pulseMilliseconds = await executeExpression<number>(`document.getElementById('notInDiagramPopup').getAnimations()[0].currentTime`);
    assert.ok(pulseMilliseconds < 1500, `pulse time ${pulseMilliseconds}`);
    // Check: 3.5 seconds after the first show, the popup still shows.
    await waitMilliseconds(1500);
    assert.equal(await popupIsVisible(), true);
});

test('test_search_clear_button_hides_the_popup', async () => {
    // Action: show the popup.
    await startPopupSearch('hidden one');
    assert.equal(await popupIsVisible(), true);
    // Action: click the clear button.
    await dispatchClickWithMouse('#searchClearBtn');
    // Check: the popup is gone at once.
    assert.equal(await popupIsVisible(), false);
});

test('test_search_word_with_no_match_hides_the_popup', async () => {
    // Action: show the popup.
    await startPopupSearch('hidden one');
    assert.equal(await popupIsVisible(), true);
    // Action: type more, so the word has no match.
    await typeSearch('hidden onex');
    // Check: the popup is gone.
    assert.equal(await popupIsVisible(), false);
});

test('test_search_erased_word_hides_the_popup', async () => {
    // Action: show the popup.
    await startPopupSearch('hidden one');
    assert.equal(await popupIsVisible(), true);
    // Action: erase the word with the keyboard.
    await typeSearch('');
    // Check: the popup is gone.
    assert.equal(await popupIsVisible(), false);
});

test('test_search_with_a_parse_error_shows_no_popup', async () => {
    // Action: search a comment word while the diagram text has a parse error.
    await startPopupSearch('hidden one', PARSE_ERROR_SOURCE);
    // Check: there is a match and no popup.
    assert.equal((await searchState()).counter, '1 / 1');
    assert.equal(await popupIsVisible(), false);
});

test('test_search_match_hidden_by_the_filtered_route_view_shows_the_view_type_reason', async () => {
    // Action: search the text of a block that the filtered route view hides.
    await startFilteredRouteViewSearch('No block');
    // Check: the popup names the view type.
    assert.equal(await popupIsVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: hidden by view type');
});

test('test_search_next_button_with_every_match_hidden_shows_the_popup_again', async () => {
    // Action: search a block name that the filtered route view hides, then let the popup go.
    await shortenPopupTimer();
    await startFilteredRouteViewSearch('B_NO');
    // await waitMilliseconds(3500);
    await waitForHiddenPopup();
    assert.equal(await popupIsVisible(), false);
    // Action: click >.
    await dispatchClickWithMouse('#searchNextBtn');
    // Check: the popup shows again.
    assert.equal(await popupIsVisible(), true);
});
