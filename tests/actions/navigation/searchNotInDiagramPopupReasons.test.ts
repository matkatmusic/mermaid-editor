import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { isNodeInMainView, searchState, setSearchQuery } from "../../search-helpers.ts";
import { getParseErrorSource, getTallCommentSource,isPopupVisible, readPopupText, readViewScroll, searchInFilteredRouteView, searchForPopup } from "./search-not-in-diagram-popup-helpers.ts";

async function assertCommentLineMatchShowsThePopupInTheDiagramViewCentre() {
    // Action: search a word that is only in comment lines.
    await searchForPopup('hidden one');
    // Check: the popup shows with its text.
    assert.equal(await isPopupVisible(), true);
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
}

async function assertCommentArrowLineMatchDoesNotMoveToTheDrawnBlock() {
    // Action: load the diagram, and note where the view is.
    await searchForPopup('', getTallCommentSource());
    const scrollBefore = await readViewScroll();
    // Action: search a block name whose first match is in a comment arrow line.
    await setSearchQuery('B_N59');
    // A later drawing can scroll the view, so look only after the page is quiet.
    await waitMilliseconds(1500);
    // Check: the popup names the comment.
    assert.equal(await isPopupVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: comment');
    // Check: the view did not move and the drawn block is not selected.
    assert.equal(await readViewScroll(), scrollBefore);
    assert.equal(await isNodeInMainView('B_N59'), false);
    assert.equal((await searchState()).selected, '');
}

async function assertPropsLineMatchMovesToItsBlockWithNoPopup() {
    // Action: search a word that is only in the props line of the last block.
    await searchForPopup('noteword', getTallCommentSource());
    // Check: the block is selected and on screen, and there is no popup.
    assert.equal(await isNodeInMainView('B_N59'), true);
    assert.notEqual((await searchState()).selected, '');
    assert.equal(await isPopupVisible(), false);
}

async function assertClassLineMatchShowsTheClassLineReason() {
    // Action: search a word whose first match is in a class line.
    await searchForPopup('information');
    // Check: the popup names the class line.
    assert.equal(await isPopupVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: class line');
}

async function assertSearchWithAParseErrorShowsNoPopup() {
    // Action: search a comment word while the diagram text has a parse error.
    await searchForPopup('hidden one', getParseErrorSource());
    // Check: there is a match and no popup.
    assert.equal((await searchState()).counter, '1 / 1');
    assert.equal(await isPopupVisible(), false);
}

async function assertMatchHiddenByTheFilteredRouteViewShowsTheViewTypeReason() {
    // Action: search the text of a block that the filtered route view hides.
    await searchInFilteredRouteView('No block');
    // Check: the popup names the view type.
    assert.equal(await isPopupVisible(), true);
    assert.equal(await readPopupText(), 'not in diagram: hidden by view type');
}

function registerSearchNotInDiagramPopupReasonTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_search_comment_line_match_shows_the_popup_in_the_diagram_view_centre', assertCommentLineMatchShowsThePopupInTheDiagramViewCentre);
    test('test_search_comment_arrow_line_match_does_not_move_to_the_drawn_block', assertCommentArrowLineMatchDoesNotMoveToTheDrawnBlock);
    test('test_search_props_line_match_moves_to_its_block_with_no_popup', assertPropsLineMatchMovesToItsBlockWithNoPopup);
    test('test_search_class_line_match_shows_the_class_line_reason', assertClassLineMatchShowsTheClassLineReason);
    test('test_search_with_a_parse_error_shows_no_popup', assertSearchWithAParseErrorShowsNoPopup);
    test('test_search_match_hidden_by_the_filtered_route_view_shows_the_view_type_reason', assertMatchHiddenByTheFilteredRouteViewShowsTheViewTypeReason);
}

describe("search not in diagram popup reasons", registerSearchNotInDiagramPopupReasonTests);
