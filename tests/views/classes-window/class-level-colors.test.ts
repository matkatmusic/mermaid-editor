import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { PLAIN_CLASS_LINE, openClassesWindow, setPickerColor, readClassLine, readPicker } from "./class-level-colors-helpers.ts";

// test('test_classes_window_row_shows_level_1_and_level_5_pickers', async () => {
//     await openClassesWindow(PLAIN_CLASS_LINE);
//     const labels = await executeExpression("[...document.querySelectorAll('#classesList .classes-level')].map((label) => label.textContent.trim())");
//     assert.deepEqual(labels, ['Level 1', 'Level 5']);
// });

async function assertClassesWindowShowsOneHeaderRow() {
    await openClassesWindow(`${PLAIN_CLASS_LINE}\n  classDef backwards fill:#f7c8c8,stroke:#a26f6f`);
    const headers = await executeExpression("[...document.querySelectorAll('#classesList .classes-header')].map((header) => [...header.children].map((cell) => cell.textContent))");
    // assert.deepEqual(headers, [['', '', 'Level 1', 'Level 5']]);
    assert.deepEqual(headers, [['fill', 'stroke', 'Levels', 'Level 1', 'Level 5']]);
}

async function assertClassRowShowsNoLevelText() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.doesNotMatch(await executeExpression<string>("document.querySelector('#classesList .classes-row').textContent"), /Level/);
}

async function assertEachLevelPickerHasScreenReaderName() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    const names = await executeExpression("[...document.querySelectorAll('#classesList .classes-level1, #classesList .classes-level5')].map((input) => input.getAttribute('aria-label'))");
    assert.deepEqual(names, ['Level 1', 'Level 5']);
}

async function assertEachHeaderStandsAboveItsColumn() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    const offsets = await executeExpression<number[]>(`(() => {
        const center = (element) => element.getBoundingClientRect().x + element.getBoundingClientRect().width / 2;
        const cells = [...document.querySelector('#classesList .classes-header').children];
        const columns = ['classes-fill', 'classes-stroke', 'classes-levels', 'classes-level1', 'classes-level5'];
        return columns.map((column, place) => center(cells[place]) - center(document.querySelector('#classesList .' + column)));
    })()`);
    for (const offset of offsets) {
        const isOffsetUnderOnePixel = Math.abs(offset) < 1;
        assert.ok(isOffsetUnderOnePixel, String(offsets));
    }
}

async function assertLevelPickersStartWithDefaultColors() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await readPicker('classes-level1'), '#677a66');
    assert.equal(await readPicker('classes-level5'), '#c8f7c5');
}

async function assertPickingLevel1ColorWritesOnlyThatValue() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await setPickerColor('classes-level1', '#000000');
    assert.equal(await readClassLine(), `${PLAIN_CLASS_LINE},level1:#000000`);
}

async function assertPickingLevel5ColorWritesThatValue() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await setPickerColor('classes-level5', '#ffffff');
    assert.equal(await readClassLine(), `${PLAIN_CLASS_LINE},level5:#ffffff`);
}

async function assertNewClassDialogHasNoLevelPickers() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await executeExpression("document.querySelectorAll('#classEditorDialog input[type=\"color\"]').length"), 2);
}

function registerClassLevelColorsTests() {
    registerBrowserHooks(import.meta.url);
    test('test_classes_window_shows_one_header_row_with_level_1_and_level_5', assertClassesWindowShowsOneHeaderRow);
    test('test_a_class_row_shows_no_level_text', assertClassRowShowsNoLevelText);
    test('test_each_level_picker_has_a_name_for_a_screen_reader', assertEachLevelPickerHasScreenReaderName);
    // test('test_each_level_header_stands_above_its_picker_column', async () => {
    test('test_each_header_stands_above_its_column', assertEachHeaderStandsAboveItsColumn);
    test('test_level_pickers_start_with_the_default_colors', assertLevelPickersStartWithDefaultColors);
    test('test_picking_a_level_1_color_writes_only_that_value_to_the_class_line', assertPickingLevel1ColorWritesOnlyThatValue);
    test('test_picking_a_level_5_color_writes_that_value_to_the_class_line', assertPickingLevel5ColorWritesThatValue);
    test('test_the_new_class_dialog_has_no_level_pickers', assertNewClassDialogHasNoLevelPickers);
}

describe("class level colors", registerClassLevelColorsTests);
