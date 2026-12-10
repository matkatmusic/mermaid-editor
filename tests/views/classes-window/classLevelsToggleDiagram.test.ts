import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import {
    getOffPinkLine, getPickedOffPinkLine,
    openDiagram, openClassesWindow, toggleClassLevelsCheckbox, readLook,
} from "./classLevelsToggleHelpers.ts";

async function assertOffBlockHasClassFillThinBorderAndNoBadge() {
    await openDiagram(getOffPinkLine());
    const levelBlock = await readLook('B_PINK_THREE');
    assert.deepEqual(levelBlock, await readLook('B_PINK_NONE'));
    assert.equal(levelBlock.fill, 'rgb(248, 200, 200)');
    assert.equal(levelBlock.strokeWidth, 1);
    assert.equal(levelBlock.badgeText, null);
}

async function assertEachBlockOfOffClassHasPickedLevelFill() {
    await openDiagram(getPickedOffPinkLine());
    for (const id of ['B_PINK_THREE', 'B_PINK_NONE']) {
        const look = await readLook(id);
        assert.equal(look.fill, 'rgb(0, 0, 0)');
        assert.equal(look.textColor, 'rgb(255, 255, 255)');
        assert.equal(look.strokeWidth, 1);
        assert.equal(look.badgeText, null);
    }
}

async function assertOffClassLeavesMarksOfOnClass() {
    await openDiagram(getOffPinkLine());
    assert.equal((await readLook('B_BLUE_THREE')).badgeText, '⇧3');
}

async function assertToggleOnBringsLevelMarksBack() {
    await openClassesWindow(getOffPinkLine());
    await toggleClassLevelsCheckbox('pink');
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_PINK_THREE-\"] .level-badge')");
    assert.equal((await readLook('B_PINK_THREE')).strokeWidth, 4);
}

async function assertLevelsToggleLeavesNoUnknownStyleOnDrawnBlock() {
    await openDiagram(getOffPinkLine());
    assert.equal(await executeExpression("[...document.querySelectorAll('#diagram style')].some((style) => /levels/.test(style.textContent))"), false);
    assert.doesNotMatch(await executeExpression<string>("document.querySelector('#diagram [id*=\"flowchart-B_PINK_NONE-\"] rect').getAttribute('style')"), /levels/);
    assert.deepEqual(await executeExpression('window.pageErrorTexts'), []);
}

function registerClassLevelsToggleDiagramTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_an_off_block_has_the_class_fill_a_thin_border_and_no_badge', assertOffBlockHasClassFillThinBorderAndNoBadge);
    test('test_each_block_of_an_off_class_has_the_picked_level_5_fill_with_readable_text', assertEachBlockOfOffClassHasPickedLevelFill);
    test('test_an_off_class_leaves_the_marks_of_an_on_class', assertOffClassLeavesMarksOfOnClass);
    test('test_toggle_on_brings_the_level_marks_back', assertToggleOnBringsLevelMarksBack);
    test('test_the_levels_toggle_puts_no_unknown_style_on_a_drawn_block', assertLevelsToggleLeavesNoUnknownStyleOnDrawnBlock);
}

describe("class levels toggle diagram", registerClassLevelsToggleDiagramTests);
