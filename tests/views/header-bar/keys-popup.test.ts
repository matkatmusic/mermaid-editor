import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../path-view-helpers.ts";
import { KEY_GROUPS } from "../../../source/views/header-bar/key-list.ts";

registerBrowserHooks(import.meta.url);

async function startWithClosedPopup() {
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

test("test_the_keys_popup_is_hidden_until_the_keys_button_is_clicked", async () => {
    await startWithClosedPopup();
    assert.equal(await executeExpression("document.getElementById('keysBtn').textContent"), "Keys");
    assert.equal(await isPopupShown(), false);
});

test("test_a_click_on_keys_shows_every_key_of_the_key_list", async () => {
    await startWithClosedPopup();
    await openPopup();
    assert.equal(await isPopupShown(), true);
    const shownRows = JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#keysPopup tr')].map((row) => [...row.cells].map((cell) => cell.textContent)))"));
    const listedRows = KEY_GROUPS.flatMap((group) => [[group.title], ...group.keys]);
    assert.deepEqual(shownRows, listedRows);
});

test("test_a_second_click_on_keys_closes_the_popup", async () => {
    await startWithClosedPopup();
    await openPopup();
    await dispatchClickWithMouse("#keysBtn");
    await waitForExpression("!document.getElementById('keysMenu').open");
    assert.equal(await isPopupShown(), false);
});

test("test_the_keys_popup_is_drawn_complete_inside_the_window_above_the_page", async () => {
    await startWithClosedPopup();
    await openPopup();
    const place = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const popup = document.getElementById('keysPopup');
        const rect = popup.getBoundingClientRect();
        const isOnTop = [rect.top + 5, rect.bottom - 5].every((y) => popup.contains(document.elementFromPoint(rect.left + rect.width / 2, y)));
        return { isOnTop, isInside: rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight };
    })())`));
    assert.deepEqual(place, { isOnTop: true, isInside: true });
});
