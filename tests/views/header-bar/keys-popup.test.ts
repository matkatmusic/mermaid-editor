import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, getHighlightedNodeIds, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";
import { getKeyGroups } from "../../../source/views/header-bar/key-list.ts";

async function resetToClosedPopup() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("document.getElementById('keysMenu').open = false");
}

async function openPopup() {
    await dispatchClickWithMouse("#keysBtn");
    await waitForExpression("document.getElementById('keysMenu').open");
}

function isPopupShown() {
    return executeExpression<boolean>("document.getElementById('keysPopup').checkVisibility()");
}

async function assertPopupIsHiddenUntilKeysButtonIsClicked() {
    await resetToClosedPopup();
    assert.equal(await executeExpression("document.getElementById('keysBtn').textContent"), "Keys");
    assert.equal(await isPopupShown(), false);
}

async function assertClickOnKeysShowsEveryKeyOfKeyList() {
    await resetToClosedPopup();
    await openPopup();
    assert.equal(await isPopupShown(), true);
    const shownRows = JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#keysPopup tr')].map((row) => [...row.cells].map((cell) => cell.textContent)))"));
    const listedRows: (string | string[])[][] = [];
    for (const group of getKeyGroups()) {
        listedRows.push([group.title]);
        listedRows.push(...group.keys);
    }
    assert.deepEqual(shownRows, listedRows);
}

async function assertSecondClickOnKeysClosesPopup() {
    await resetToClosedPopup();
    await openPopup();
    await dispatchClickWithMouse("#keysBtn");
    await waitForExpression("!document.getElementById('keysMenu').open");
    assert.equal(await isPopupShown(), false);
}

async function assertCategoryTitleIs2pxLargerThanItems() {
    await resetToClosedPopup();
    await openPopup();
    const sizes: number[] = JSON.parse(await executeExpression<string>("JSON.stringify(['th', 'td'].map((cell) => parseFloat(getComputedStyle(document.querySelector('#keysPopup ' + cell)).fontSize)))"));
    assert.equal(sizes[0]! - sizes[1]!, 2);
}

async function assertEveryKeyCommandHasCodeSnippetFont() {
    await resetToClosedPopup();
    await openPopup();
    const fonts = JSON.parse(await executeExpression<string>("JSON.stringify([...new Set([...document.querySelectorAll('#keysPopup td:first-child')].map((cell) => getComputedStyle(cell).fontFamily))])"));
    assert.deepEqual(fonts, ["monospace"]);
}

// The popup covers the diagram middle, so the click goes 30 px left of it.
async function dispatchClickLeftOfPopup() {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.getElementById('keysPopup').getBoundingClientRect();
        return { x: rect.left - 30, y: rect.top + 100 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
}

async function assertClickOutsideKeysPopupClosesIt() {
    await resetToClosedPopup();
    await openPopup();
    await dispatchClickLeftOfPopup();
    assert.equal(await isPopupShown(), false);
}

async function assertClickInsideKeysPopupKeepsItOpen() {
    await resetToClosedPopup();
    await openPopup();
    await dispatchClickWithMouse("#keysPopup th");
    assert.equal(await isPopupShown(), true);
}

async function assertEscapeClosesOpenKeysPopup() {
    await resetToClosedPopup();
    await openPopup();
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await isPopupShown(), false);
}

async function assertEscapeThatClosesKeysPopupKeepsBlockSelection() {
    await resetToClosedPopup();
    await dispatchMouseClickOnNode("B_Start");
    assert.deepEqual(await getHighlightedNodeIds(), ["B_Start"]);
    await openPopup();
    await dispatchKeyPress(KeyName.Escape);
    assert.deepEqual(await getHighlightedNodeIds(), ["B_Start"]);
}

async function assertEscapeWithClosedKeysPopupRemovesBlockSelection() {
    await resetToClosedPopup();
    await dispatchMouseClickOnNode("B_Start");
    assert.deepEqual(await getHighlightedNodeIds(), ["B_Start"]);
    await dispatchKeyPress(KeyName.Escape);
    assert.deepEqual(await getHighlightedNodeIds(), []);
}

async function assertKeysPopupIsDrawnCompleteInsideWindowAbovePage() {
    await resetToClosedPopup();
    await openPopup();
    const place = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const popup = document.getElementById('keysPopup');
        const rect = popup.getBoundingClientRect();
        const isOnTop = [rect.top + 5, rect.bottom - 5].every((y) => popup.contains(document.elementFromPoint(rect.left + rect.width / 2, y)));
        return { isOnTop, isInside: rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight };
    })())`));
    assert.deepEqual(place, { isOnTop: true, isInside: true });
}

function registerKeysPopupTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_keys_popup_is_hidden_until_the_keys_button_is_clicked", assertPopupIsHiddenUntilKeysButtonIsClicked);
    test("test_a_click_on_keys_shows_every_key_of_the_key_list", assertClickOnKeysShowsEveryKeyOfKeyList);
    test("test_a_second_click_on_keys_closes_the_popup", assertSecondClickOnKeysClosesPopup);
    test("test_a_category_title_is_2px_larger_than_the_items", assertCategoryTitleIs2pxLargerThanItems);
    test("test_every_key_command_has_the_font_of_a_code_snippet", assertEveryKeyCommandHasCodeSnippetFont);
    test("test_a_click_outside_the_keys_popup_closes_it", assertClickOutsideKeysPopupClosesIt);
    test("test_a_click_inside_the_keys_popup_keeps_it_open", assertClickInsideKeysPopupKeepsItOpen);
    test("test_escape_closes_the_open_keys_popup", assertEscapeClosesOpenKeysPopup);
    test("test_escape_that_closes_the_keys_popup_keeps_the_block_selection", assertEscapeThatClosesKeysPopupKeepsBlockSelection);
    test("test_escape_with_a_closed_keys_popup_removes_the_block_selection", assertEscapeWithClosedKeysPopupRemovesBlockSelection);
    test("test_the_keys_popup_is_drawn_complete_inside_the_window_above_the_page", assertKeysPopupIsDrawnCompleteInsideWindowAbovePage);
}

describe("keys popup", registerKeysPopupTests);
