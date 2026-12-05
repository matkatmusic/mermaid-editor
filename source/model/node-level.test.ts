import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSourceWithLevelBadges, selectLevelTextColor, computeContrastRatio, computeLevelFill, computeLevelShade } from "./node-level.ts";
import type { Rgb } from "./node-level.ts";

function buildLeveledSource(level: number, declaration: string) {
    return `flowchart TD\n  %% ==props==: {"blockId":"B_A","level":${level}}\n  ${declaration}`;
}

function readDeclaration(source: string) {
    return source.split('\n').at(-1)!;
}

function getPink(): Rgb {
    return [248, 200, 200];
}

function compareNumbersAscending(first: number, second: number) {
    return first - second;
}

function assertLevelBadgeGoesBeforeTextOfBlock() {
    const line = readDeclaration(buildSourceWithLevelBadges(buildLeveledSource(3, 'B_A["Text"]')));
    // assert.match(line, /^  B_A\["<div class='level-badge' style='[^']*'>⇧3<\/div>Text"\]$/);
    assert.equal(line, `  B_A["<div class='level-badge level-badge-3'>⇧3</div>Text"]`);
}

function assertLevelBadgeGoesBeforeTextOfDiamond() {
    const line = readDeclaration(buildSourceWithLevelBadges(buildLeveledSource(2, 'B_A{"Ask?"}')));
    // assert.match(line, /^  B_A\{"<div class='level-badge' style='[^']*'>⇧2<\/div>Ask\?"\}$/);
    assert.equal(line, `  B_A{"<div class='level-badge level-badge-2'>⇧2</div>Ask?"}`);
}

function assertLevelBadgeGoesBeforeTextOfHexagon() {
    const line = readDeclaration(buildSourceWithLevelBadges(buildLeveledSource(2, 'B_A{{"Ask?"}}')));
    // assert.match(line, /^  B_A\{\{"<div class='level-badge' style='[^']*'>⇧2<\/div>Ask\?"\}\}$/);
    assert.equal(line, `  B_A{{"<div class='level-badge level-badge-2'>⇧2</div>Ask?"}}`);
}

function assertLevelBadgePutsQuotesAroundTextWithNoQuotes() {
    const line = readDeclaration(buildSourceWithLevelBadges(buildLeveledSource(4, 'B_A[New idea]')));
    // assert.match(line, /^  B_A\["<div class='level-badge' style='[^']*'>⇧4<\/div>New idea"\]$/);
    assert.equal(line, `  B_A["<div class='level-badge level-badge-4'>⇧4</div>New idea"]`);
}

function assertBlockWithNoLevelIsUnchanged() {
    const source = 'flowchart TD\n  %% ==props==: {"blockId":"B_A","note":"n"}\n  B_A["Text"]';
    assert.equal(buildSourceWithLevelBadges(source), source);
}

test("test_level_badge_goes_before_the_text_of_a_block", assertLevelBadgeGoesBeforeTextOfBlock);

test("test_level_badge_goes_before_the_text_of_a_diamond", assertLevelBadgeGoesBeforeTextOfDiamond);

test("test_level_badge_goes_before_the_text_of_a_hexagon", assertLevelBadgeGoesBeforeTextOfHexagon);

test("test_level_badge_puts_quotes_around_a_text_with_no_quotes", assertLevelBadgePutsQuotesAroundTextWithNoQuotes);

test("test_a_block_with_no_level_is_unchanged", assertBlockWithNoLevelIsUnchanged);

// The badge font size is a page style now: tests/views/main-diagram/level-badge.test.ts checks it.
// test("test_level_badge_text_is_larger_for_a_larger_level", () => {
//     const sizes = [1, 2, 3, 4, 5].map((level) => Number(buildSourceWithLevelBadges(buildLeveledSource(level, 'B_A["T"]')).match(/font-size:(\d+)px/)![1]));
//     assert.deepEqual(sizes, [10, 11, 12, 13, 14]);
// });

function assertLevel5KeepsTheClassColor() {
    assert.deepEqual(computeLevelShade(getPink(), 5), getPink());
}

function assertEachLargerLevelIsBrighter() {
    const reds: number[] = [];
    for (const level of [1, 2, 3, 4, 5]) {
        reds.push(computeLevelShade(getPink(), level)[0]);
    }
    assert.deepEqual(reds, [...reds].sort(compareNumbersAscending));
    assert.equal(new Set(reds).size, 5);
}

function assertLevelFillIsEvenMixOfTheTwoLevelColors() {
    const fills: number[] = [];
    for (const level of [1, 2, 3, 4, 5]) {
        fills.push(computeLevelFill(getPink(), level, [0, 0, 0], [200, 100, 40])[0]);
    }
    assert.deepEqual(fills, [0, 50, 100, 150, 200]);
}

function assertWithNoPickedColorsLevel1IsTheShadeAndLevel5TheClassColor() {
    assert.deepEqual(computeLevelFill(getPink(), 1), computeLevelShade(getPink(), 1));
    assert.deepEqual(computeLevelFill(getPink(), 5), getPink());
}

function assertBlockOfLevelsOffClassGetsNoBadge() {
    const source = `${buildLeveledSource(3, 'B_A["Text"]')}\n  classDef pink fill:#f8c8c8,levels:off\n  class B_A pink`;
    assert.equal(buildSourceWithLevelBadges(source), source);
}

function assertBlackTextIsChosenOnLightColor() {
    assert.deepEqual(selectLevelTextColor([getPink()]), [0, 0, 0]);
}

function assertWhiteTextIsChosenOnDarkColor() {
    assert.deepEqual(selectLevelTextColor([[60, 60, 90]]), [255, 255, 255]);
}

function assertContrastOfBlackOnWhiteIs21() {
    assert.equal(Math.round(computeContrastRatio([0, 0, 0], [255, 255, 255])), 21);
}

test("test_level_5_keeps_the_class_color", assertLevel5KeepsTheClassColor);

test("test_each_larger_level_is_brighter", assertEachLargerLevelIsBrighter);

test("test_the_level_fill_is_an_even_mix_of_the_two_level_colors", assertLevelFillIsEvenMixOfTheTwoLevelColors);

test("test_with_no_picked_colors_level_1_is_the_shade_and_level_5_the_class_color", assertWithNoPickedColorsLevel1IsTheShadeAndLevel5TheClassColor);

test("test_a_block_of_a_levels_off_class_gets_no_badge", assertBlockOfLevelsOffClassGetsNoBadge);

test("test_black_text_is_chosen_on_a_light_color", assertBlackTextIsChosenOnLightColor);

test("test_white_text_is_chosen_on_a_dark_color", assertWhiteTextIsChosenOnDarkColor);

test("test_contrast_of_black_on_white_is_21", assertContrastOfBlackOnWhiteIs21);
