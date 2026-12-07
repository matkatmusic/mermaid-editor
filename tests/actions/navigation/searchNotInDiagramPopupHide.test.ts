import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { searchState, setSearchQuery } from "../../search-helpers.ts";
import { triggerNewestPopupTimer, installHeldPopupTimers, isPopupVisible, searchInFilteredRouteView, searchForPopup } from "./search-not-in-diagram-popup-helpers.ts";

async function resetPopupTimers() {
    await executeExpression("if (window.realSetTimeout) { window.setTimeout = window.realSetTimeout; window.realSetTimeout = null; }");
}

async function assertSearchPopupIsHiddenAfter3Seconds() {
    // Action: show the popup.
    await installHeldPopupTimers();
    await searchForPopup('hidden one');
    assert.equal(await isPopupVisible(), true);
    // Check: the popup has one 3 second timer, and is gone when that timer ends.
    assert.equal(await executeExpression("window.heldPopupTimers.length"), 1);
    await triggerNewestPopupTimer();
    assert.equal(await isPopupVisible(), false);
}

async function assertSearchMoveToADrawnBlockHidesThePopup() {
    // Action: show the popup on the comment match.
    await searchForPopup('mixed');
    assert.equal((await searchState()).counter, '1 / 2');
    assert.equal(await isPopupVisible(), true);
    // Action: click > to go to the match in the drawn block.
    await dispatchClickWithMouse('#searchNextBtn');
    // Check: the popup is gone at once.
    assert.equal((await searchState()).counter, '2 / 2');
    assert.equal(await isPopupVisible(), false);
}

async function assertSearchMoveToAnotherUndrawnMatchStarts3SecondsAgain() {
    // Action: show the popup on the first comment match.
    await searchForPopup('hidden');
    assert.equal(await isPopupVisible(), true);
    // Action: after 2 seconds, click > to go to the second comment match.
    await waitMilliseconds(2000);
    await dispatchClickWithMouse('#searchNextBtn');
    assert.equal((await searchState()).counter, '2 / 2');
    // Check: the pulse starts again.
    const pulseMilliseconds = await executeExpression<number>(`document.getElementById('notInDiagramPopup').getAnimations()[0].currentTime`);
    assert.ok(pulseMilliseconds < 1500, `pulse time ${pulseMilliseconds}`);
    // Check: 3.5 seconds after the first show, the popup still shows.
    await waitMilliseconds(1500);
    assert.equal(await isPopupVisible(), true);
}

async function assertSearchClearButtonHidesThePopup() {
    // Action: show the popup.
    await searchForPopup('hidden one');
    assert.equal(await isPopupVisible(), true);
    // Action: click the clear button.
    await dispatchClickWithMouse('#searchClearBtn');
    // Check: the popup is gone at once.
    assert.equal(await isPopupVisible(), false);
}

async function assertSearchWordWithNoMatchHidesThePopup() {
    // Action: show the popup.
    await searchForPopup('hidden one');
    assert.equal(await isPopupVisible(), true);
    // Action: type more, so the word has no match.
    await setSearchQuery('hidden onex');
    // Check: the popup is gone.
    assert.equal(await isPopupVisible(), false);
}

async function assertSearchErasedWordHidesThePopup() {
    // Action: show the popup.
    await searchForPopup('hidden one');
    assert.equal(await isPopupVisible(), true);
    // Action: erase the word with the keyboard.
    await setSearchQuery('');
    // Check: the popup is gone.
    assert.equal(await isPopupVisible(), false);
}

async function assertSearchNextButtonWithEveryMatchHiddenShowsThePopupAgain() {
    // Action: search a block name that the filtered route view hides, then let the popup go.
    await installHeldPopupTimers();
    await searchInFilteredRouteView('B_NO');
    await triggerNewestPopupTimer();
    assert.equal(await isPopupVisible(), false);
    // Action: click >.
    await dispatchClickWithMouse('#searchNextBtn');
    // Check: the popup shows again.
    assert.equal(await isPopupVisible(), true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    afterEach(resetPopupTimers);
    test('test_search_popup_is_hidden_after_3_seconds', assertSearchPopupIsHiddenAfter3Seconds);
    test('test_search_move_to_a_drawn_block_hides_the_popup', assertSearchMoveToADrawnBlockHidesThePopup);
    test('test_search_move_to_another_undrawn_match_starts_the_3_seconds_again', assertSearchMoveToAnotherUndrawnMatchStarts3SecondsAgain);
    test('test_search_clear_button_hides_the_popup', assertSearchClearButtonHidesThePopup);
    test('test_search_word_with_no_match_hides_the_popup', assertSearchWordWithNoMatchHidesThePopup);
    test('test_search_erased_word_hides_the_popup', assertSearchErasedWordHidesThePopup);
    test('test_search_next_button_with_every_match_hidden_shows_the_popup_again', assertSearchNextButtonWithEveryMatchHiddenShowsThePopupAgain);
}

if (import.meta.main) {
    main();
}
