import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import {
    LEVEL_LINE, PINK_LINE, OFF_PINK_LINE, PICKED_OFF_PINK_LINE,
    openClassesWindow, toggleClassLevelsCheckbox, readToggle, readPickerVisibility, readPinkLine, readSavedLines,
} from "./class-levels-toggle-helpers.ts";

async function assertLevelsToggleStartsOnForAClassLineThatSaysNothing() {
    await openClassesWindow(PINK_LINE);
    assert.equal(await readToggle('pink'), true);
    assert.deepEqual(await readPickerVisibility('pink'), ['visible', 'visible']);
}

async function assertLevelsToggleHasANameForAScreenReader() {
    await openClassesWindow(PINK_LINE);
    assert.equal(await executeExpression("document.querySelector('#classesList .classes-levels input').getAttribute('aria-label')"), 'Levels');
}

async function assertToggleOffHidesOnlyTheTwoPickersOfItsRow() {
    await openClassesWindow(PINK_LINE);
    await toggleClassLevelsCheckbox('pink');
    assert.equal(await readToggle('pink'), false);
    assert.deepEqual(await readPickerVisibility('pink'), ['hidden', 'hidden']);
    assert.deepEqual(await readPickerVisibility('blue'), ['visible', 'visible']);
}

async function assertToggleOffWritesTheKeyAndToggleOnRemovesIt() {
    await openClassesWindow(PINK_LINE);
    await toggleClassLevelsCheckbox('pink');
    assert.equal(await readPinkLine(), OFF_PINK_LINE);
    await toggleClassLevelsCheckbox('pink');
    assert.equal(await readPinkLine(), PINK_LINE);
}

async function assertHandWrittenLevelsOffLineSurvivesALoadAFillChangeAndASave() {
    await openClassesWindow(PICKED_OFF_PINK_LINE);
    await executeExpression(`(() => { const input = document.querySelector('#classesList [data-class-name="pink"] .classes-fill'); input.value = '#ffeedd'; input.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()`);
    assert.ok((await readSavedLines()).includes(PICKED_OFF_PINK_LINE.replace('#f8c8c8', '#ffeedd')));
}

async function assertToggleOffKeepsTheSavedLevelOfABlock() {
    await openClassesWindow(PINK_LINE);
    await toggleClassLevelsCheckbox('pink');
    const lines = await readSavedLines();
    assert.ok(lines.includes(OFF_PINK_LINE));
    assert.ok(lines.includes(LEVEL_LINE));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_the_levels_toggle_starts_on_for_a_class_line_that_says_nothing', assertLevelsToggleStartsOnForAClassLineThatSaysNothing);
    test('test_the_levels_toggle_has_a_name_for_a_screen_reader', assertLevelsToggleHasANameForAScreenReader);
    test('test_toggle_off_hides_only_the_two_pickers_of_its_row', assertToggleOffHidesOnlyTheTwoPickersOfItsRow);
    test('test_toggle_off_writes_the_key_and_toggle_on_removes_it', assertToggleOffWritesTheKeyAndToggleOnRemovesIt);
    test('test_a_hand_written_levels_off_line_survives_a_load_a_fill_change_and_a_save', assertHandWrittenLevelsOffLineSurvivesALoadAFillChangeAndASave);
    test('test_toggle_off_keeps_the_saved_level_of_a_block', assertToggleOffKeepsTheSavedLevelOfABlock);
}

if (import.meta.main) {
    main();
}
