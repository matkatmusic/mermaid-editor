import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";

// const OPTION_IDS = ["functionsOnlyToggle", "copyIdOnSelectToggle", "exportAllPathsBtn"];
function getOptionIds(): string[] {
    return ["functionsOnlyToggle", "exportAllPathsBtn"];
}

function getIsMenuOpenExpression(): string {
    return "document.getElementById('viewOptionsMenu').open";
}

async function resetEditorWithTheMenuClosed() {
    await resetEditorFixture();
    await executeExpression(`${getIsMenuOpenExpression()} = false`);
}

async function openTheMenuWithTheMouse() {
    await dispatchClickWithMouse("#viewOptionsBtn");
    await waitForExpression(getIsMenuOpenExpression());
}

async function readShownOptionIds(): Promise<string[]> {
    return JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#viewOptionsMenuItems input, #viewOptionsMenuItems button')].filter((each) => each.checkVisibility()).map((each) => each.id))"));
}

async function assertHeaderShowsOnlyTheOptionsButtonWhileTheMenuIsClosed() {
    await resetEditorWithTheMenuClosed();
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenu').parentElement.id"), "header");
    assert.equal(await executeExpression("document.getElementById('viewOptionsBtn').textContent"), "Options");
    assert.deepEqual(await readShownOptionIds(), []);
}

async function assertOptionsMenuHasNoCopyIdItem() {
    await resetEditorWithTheMenuClosed();
    assert.equal(await executeExpression("document.getElementById('viewOptionsMenuItems').textContent.includes('Copy ID')"), false);
}

async function assertClickOnOptionsButtonOpensMenuWithTheOptions() {
    await resetEditorWithTheMenuClosed();
    await openTheMenuWithTheMouse();
    assert.deepEqual(await readShownOptionIds(), getOptionIds());
}

async function assertMenuStaysOpenAfterClickOnCheckbox(checkboxId: string) {
    await resetEditorWithTheMenuClosed();
    await openTheMenuWithTheMouse();
    const readChecked = `document.getElementById('${checkboxId}').checked`;
    const checkedBefore = await executeExpression(readChecked);
    await dispatchClickWithMouse(`#${checkboxId}`);
    const checkedAfter = await executeExpression(readChecked);
    const isOpen = await executeExpression(getIsMenuOpenExpression());
    // Put the checkbox back for the later tests.
    await dispatchClickWithMouse(`#${checkboxId}`);
    assert.notEqual(checkedAfter, checkedBefore);
    assert.equal(isOpen, true);
}

async function assertClickOnExportAllPathsClosesTheMenu() {
    await resetEditorWithTheMenuClosed();
    await openTheMenuWithTheMouse();
    await dispatchClickWithMouse("#exportAllPathsBtn");
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
    assert.equal(await executeExpression(getIsMenuOpenExpression()), false);
}

async function assertClosedViewMenuShowsItsLongestNameWhole() {
    await resetEditorWithTheMenuClosed();
    const widths = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const select = document.getElementById('filteredRouteViewSelect');
        const shown = select.getBoundingClientRect().width;
        select.style.maxWidth = 'none';
        const whole = select.getBoundingClientRect().width;
        select.style.maxWidth = '';
        return { shown, whole };
    })())`)) as { shown: number; whole: number };
    assert.equal(widths.shown, widths.whole);
}

function registerOptionsMenuTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_header_shows_only_the_options_button_while_the_options_menu_is_closed", assertHeaderShowsOnlyTheOptionsButtonWhileTheMenuIsClosed);
    test("test_the_options_menu_has_no_copy_id_item", assertOptionsMenuHasNoCopyIdItem);
    // test("test_a_click_on_the_options_button_opens_a_menu_with_the_three_options", assertClickOnOptionsButtonOpensMenuWithTheOptions);
    test("test_a_click_on_the_options_button_opens_a_menu_with_the_two_options", assertClickOnOptionsButtonOpensMenuWithTheOptions);
    // for (const checkboxId of ["functionsOnlyToggle", "copyIdOnSelectToggle"]) {
    for (const checkboxId of ["functionsOnlyToggle"]) {
        test(`test_the_options_menu_stays_open_after_a_click_on_${checkboxId}`, assertMenuStaysOpenAfterClickOnCheckbox.bind(null, checkboxId));
    }
    test("test_a_click_on_export_all_paths_closes_the_options_menu", assertClickOnExportAllPathsClosesTheMenu);
    test("test_the_closed_view_menu_shows_its_longest_name_whole", assertClosedViewMenuShowsItsLongestNameWhole);
}

describe("options menu", registerOptionsMenuTests);
