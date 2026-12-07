import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { PICKED_CLASS_LINE, PLAIN_CLASS_LINE, openClassesWindow, setPickerColor, readPicker, readShape } from "./class-level-colors-helpers.ts";

async function assertBlockFillIsAnEvenMixOfTheTwoLevelColors() {
    await openClassesWindow(PICKED_CLASS_LINE);
    assert.equal((await readShape('B_ONE')).fill, 'rgb(0, 0, 0)');
    assert.equal((await readShape('B_THREE')).fill, 'rgb(128, 128, 128)');
    assert.equal((await readShape('B_FIVE')).fill, 'rgb(255, 255, 255)');
}

async function assertBlockWithNoLevelKeepsTheClassColor() {
    await openClassesWindow(PICKED_CLASS_LINE);
    assert.equal((await readShape('B_NONE')).fill, 'rgb(200, 247, 197)');
}

async function assertDefaultLevelColorsFollowALaterFillChange() {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await setPickerColor('classes-fill', '#0000ff');
    assert.equal(await readPicker('classes-level1'), '#17177d');
    assert.equal(await readPicker('classes-level5'), '#0000ff');
    assert.equal((await readShape('B_ONE')).fill, 'rgb(23, 23, 125)');
    assert.equal((await readShape('B_FIVE')).fill, 'rgb(0, 0, 255)');
}

async function assertMermaidDrawsFillAndStrokeOfAClassLineWithLevelColors() {
    await openClassesWindow(PICKED_CLASS_LINE);
    const shape = await readShape('B_NONE');
    assert.equal(shape.fill, 'rgb(200, 247, 197)');
    assert.equal(shape.stroke, 'rgb(109, 162, 111)');
}

async function assertLevelColorsPutNoUnknownStyleOnADrawnBlock() {
    await openClassesWindow(PICKED_CLASS_LINE);
    for (const id of ['B_NONE', 'B_ONE'])
        assert.doesNotMatch((await readShape(id)).style, /level/);
    assert.equal(await executeExpression("[...document.querySelectorAll('#diagram style')].some((style) => /level[15]/.test(style.textContent))"), false);
    assert.deepEqual(await executeExpression('window.pageErrorTexts'), []);
    assert.equal(await executeExpression("document.getElementById('errorLog').textContent"), '');
}

async function assertHandWrittenLevelColorsSurviveALoadAFillChangeAndASave() {
    await openClassesWindow(PICKED_CLASS_LINE);
    await setPickerColor('classes-fill', '#ffeedd');
    await waitForExpression('pendingSaveCount === 0');
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`)).text();
    assert.ok(saved.split('\n').includes(PICKED_CLASS_LINE.replace('#c8f7c5', '#ffeedd')), saved);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test('test_block_fill_is_an_even_mix_of_the_two_level_colors', assertBlockFillIsAnEvenMixOfTheTwoLevelColors);
    test('test_a_block_with_no_level_keeps_the_class_color', assertBlockWithNoLevelKeepsTheClassColor);
    test('test_default_level_colors_follow_a_later_fill_change', assertDefaultLevelColorsFollowALaterFillChange);
    test('test_mermaid_draws_fill_and_stroke_of_a_class_line_with_level_colors', assertMermaidDrawsFillAndStrokeOfAClassLineWithLevelColors);
    test('test_level_colors_put_no_unknown_style_on_a_drawn_block', assertLevelColorsPutNoUnknownStyleOnADrawnBlock);
    test('test_hand_written_level_colors_survive_a_load_a_fill_change_and_a_save', assertHandWrittenLevelColorsSurviveALoadAFillChangeAndASave);
}

if (import.meta.main) {
    main();
}
