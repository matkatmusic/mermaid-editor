import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";

registerBrowserHooks(import.meta.url);

// const OPTION_IDS = ["functionsOnlyToggle", "copyIdOnSelectToggle", "exportAllPathsBtn"];
const OPTION_IDS = ["functionsOnlyToggle", "exportAllPathsBtn"];
const IS_MENU_OPEN = "document.getElementById('viewOptionsMenu').open";

async function startWithTheMenuClosed() {
    await resetEditorFixture();
    await executeExpression(`${IS_MENU_OPEN} = false`);
}

async function openTheMenuWithTheMouse() {
    await dispatchClickWithMouse("#viewOptionsBtn");
    await waitForExpression(IS_MENU_OPEN);
}

async function readShownOptionIds(): Promise<string[]> {
    return JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#viewOptionsMenuItems input, #viewOptionsMenuItems button')].filter((each) => each.checkVisibility()).map((each) => each.id))"));
}

test("test_the_header_shows_only_the_options_button_while_the_options_menu_is_closed", async () => {
    await startWithTheMenuClosed();
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenu').parentElement.id"), "header");
    assert.equal(await executeExpression("document.getElementById('viewOptionsBtn').textContent"), "Options");
    assert.deepEqual(await readShownOptionIds(), []);
});

test("test_the_options_menu_has_no_copy_id_item", async () => {
    await startWithTheMenuClosed();
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenuItems').textContent.includes('Copy ID')"), false);
});

// test("test_a_click_on_the_options_button_opens_a_menu_with_the_three_options", async () => {
test("test_a_click_on_the_options_button_opens_a_menu_with_the_two_options", async () => {
    await startWithTheMenuClosed();
    await openTheMenuWithTheMouse();
    assert.deepEqual(await readShownOptionIds(), OPTION_IDS);
});

// for (const checkboxId of ["functionsOnlyToggle", "copyIdOnSelectToggle"]) {
for (const checkboxId of ["functionsOnlyToggle"]) {
    test(`test_the_options_menu_stays_open_after_a_click_on_${checkboxId}`, async () => {
        await startWithTheMenuClosed();
        await openTheMenuWithTheMouse();
        const readChecked = `document.getElementById('${checkboxId}').checked`;
        const checkedBefore = await executeExpression(readChecked);
        await dispatchClickWithMouse(`#${checkboxId}`);
        const checkedAfter = await executeExpression(readChecked);
        const isOpen = await executeExpression(IS_MENU_OPEN);
        // Put the checkbox back for the later tests.
        await dispatchClickWithMouse(`#${checkboxId}`);
        assert.notEqual(checkedAfter, checkedBefore);
        assert.equal(isOpen, true);
    });
}

test("test_a_click_on_export_all_paths_closes_the_options_menu", async () => {
    await startWithTheMenuClosed();
    await openTheMenuWithTheMouse();
    await dispatchClickWithMouse("#exportAllPathsBtn");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    assert.equal(await executeExpression(IS_MENU_OPEN), false);
});

test("test_the_closed_view_menu_shows_its_longest_name_whole", async () => {
    await startWithTheMenuClosed();
    const widths = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const select = document.getElementById('filteredRouteViewSelect');
        const shown = select.getBoundingClientRect().width;
        select.style.maxWidth = 'none';
        const whole = select.getBoundingClientRect().width;
        select.style.maxWidth = '';
        return { shown, whole };
    })())`)) as { shown: number; whole: number };
    assert.equal(widths.shown, widths.whole);
});
