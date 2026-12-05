import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { computeContrastRatio } from "../../../source/model/node-level.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick } from "../../editor-helpers.ts";
import { getLevels, getShapeTargets, measureBrightness, openLevels, parseRgb, readLook } from "./level-marks-helpers.ts";

async function assertEachLargerLevelHasBrighterFill() {
    await openLevels();
    const brightness: number[] = [];
    for (const level of getLevels())
        brightness.push(measureBrightness((await readLook(`B_L${level}`)).fill));
    for (let place = 1; place < brightness.length; place++)
        assert.ok(brightness[place] > brightness[place - 1], brightness.join(' '));
    assert.equal((await readLook('B_L5')).fill, (await readLook('B_NONE')).fill);
}

async function assertEachLargerLevelHasThickerBorder() {
    await openLevels();
    const widths: number[] = [];
    for (const id of getShapeTargets())
        widths.push((await readLook(id)).strokeWidth);
    for (let place = 1; place < widths.length; place++)
        assert.ok(widths[place] > widths[place - 1], widths.join(' '));
}

async function assertBlockWithNoLevelLooksAsBefore() {
    await openLevels();
    assert.deepEqual(await readLook('B_NONE'), { fill: 'rgb(248, 200, 200)', strokeWidth: 1, textColor: 'rgb(0, 0, 0)', badgeText: null });
}

async function assertBlockTextIsReadableOnEveryLevel() {
    await openLevels();
    for (const id of [...getShapeTargets(), 'Q_DIAMOND']) {
        const look = await readLook(id);
        const contrast = computeContrastRatio(parseRgb(look.textColor), parseRgb(look.fill));
        assert.ok(contrast >= 4.5, `${id} contrast ${contrast}`);
    }
}

async function assertDiamondGetsLevelShadeAndBorder() {
    await openLevels();
    const diamond = await readLook('Q_DIAMOND');
    const block = await readLook('B_L1');
    assert.equal(diamond.fill, block.fill);
    assert.equal(diamond.strokeWidth, block.strokeWidth);
}

async function assertHatchedBlockKeepsHatchInLevelShade() {
    await openLevels();
    assert.match((await readLook('B_HATCH')).fill, /url\(.*unclassed-stripe-pattern-level-1.*\)/);
}

async function assertSelectedBlockWithLevelKeepsSelectedBorder() {
    await openLevels();
    await dispatchNodeClick('B_L5');
    await executeExpression('window.editorActionPromise');
    assert.equal((await readLook('B_L5')).strokeWidth, 4);
}

function registerLevelMarksTests() {
    registerBrowserHooks(import.meta.url);
    test('test_a_selected_block_with_a_level_keeps_the_selected_border', assertSelectedBlockWithLevelKeepsSelectedBorder);
    test('test_each_larger_level_has_a_brighter_fill', assertEachLargerLevelHasBrighterFill);
    test('test_each_larger_level_has_a_thicker_border_than_no_level', assertEachLargerLevelHasThickerBorder);
    test('test_a_block_with_no_level_looks_as_before', assertBlockWithNoLevelLooksAsBefore);
    test('test_block_text_is_readable_on_every_level', assertBlockTextIsReadableOnEveryLevel);
    test('test_a_diamond_gets_the_level_shade_and_border', assertDiamondGetsLevelShadeAndBorder);
    test('test_a_hatched_block_keeps_its_hatch_in_the_level_shade', assertHatchedBlockKeepsHatchInLevelShade);
}

describe('level marks', registerLevelMarksTests);
