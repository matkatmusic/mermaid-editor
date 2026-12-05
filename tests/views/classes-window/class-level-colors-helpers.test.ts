import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { PICKED_CLASS_LINE, PLAIN_CLASS_LINE, openClassesWindow, setPickerColor, readClassLine, readPicker, readShape } from "./class-level-colors-helpers.ts";

async function assertOpenClassesWindowShowsTheGivenClassLine() {
    // Step: open the window with the plain line, then read the class line from the code box.
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await readClassLine(), PLAIN_CLASS_LINE);
}

async function assertReadPickerReturnsTheFillOfTheClass() {
    // Step: open the window with the plain line, then read the fill picker.
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await readPicker('classes-fill'), '#c8f7c5');
}

async function assertPickColorChangesTheFillInTheClassLine() {
    // Step: pick a new fill, then read the class line.
    await openClassesWindow(PLAIN_CLASS_LINE);
    await setPickerColor('classes-fill', '#0000ff');
    assert.equal(await readClassLine(), PLAIN_CLASS_LINE.replace('#c8f7c5', '#0000ff'));
}

async function assertReadShapeReturnsTheFillOfADrawnBlock() {
    // Step: open the window with the plain line, then read the fill of the block without a level.
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal((await readShape('B_NONE')).fill, 'rgb(200, 247, 197)');
}

async function assertPickedClassLineHasLevelColors() {
    // Step: open the window with the picked line, then read the level 1 picker.
    await openClassesWindow(PICKED_CLASS_LINE);
    assert.equal(await readPicker('classes-level1'), '#000000');
}

function main() {
    registerBrowserHooks(import.meta.url);
    test('test_openClassesWindow_shows_the_given_class_line', assertOpenClassesWindowShowsTheGivenClassLine);
    test('test_readPicker_returns_the_fill_of_the_class', assertReadPickerReturnsTheFillOfTheClass);
    test('test_setPickerColor_changes_the_fill_in_the_class_line', assertPickColorChangesTheFillInTheClassLine);
    test('test_readShape_returns_the_fill_of_a_drawn_block', assertReadShapeReturnsTheFillOfADrawnBlock);
    test('test_picked_class_line_has_level_colors', assertPickedClassLineHasLevelColors);
}

if (import.meta.main) {
    main();
}
