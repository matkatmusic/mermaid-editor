import { test } from "node:test";
import assert from "node:assert/strict";
import { PictureColor } from "./actionMenuPictureParts.ts";
import {
    createAddLeadingStaticPicture,
    createConvertToLeadingPicture,
    createAddStandaloneDecisionPicture,
    createAddStandaloneStaticPicture,
    createAddStaticAfterPicture,
    createBlockInsertionPicture,
    createDecisionInsertionPicture,
} from "./actionMenuPicturesInsert.ts";

function countOccurrences(text: string, pattern: RegExp): number {
    const matches = text.match(pattern);
    const hasMatches = matches !== null;
    if (hasMatches) {
        return matches.length;
    }
    return 0;
}

function test_createDecisionInsertionPicture_two_choices_has_one_more_block_than_one_choice(): void {
    // Step: make a picture with one choice and a picture with two choices.
    const oneChoice = createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Pink, hasTwoChoices: false, shiftY: 0 });
    const twoChoices = createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Pink, hasTwoChoices: true, shiftY: 0 });
    // Step: the two-choice picture has exactly one more block.
    assert.equal(countOccurrences(twoChoices, /<rect/g), countOccurrences(oneChoice, /<rect/g) + 1);
}
test("test_createDecisionInsertionPicture_two_choices_has_one_more_block_than_one_choice", test_createDecisionInsertionPicture_two_choices_has_one_more_block_than_one_choice);

function test_createDecisionInsertionPicture_shiftY_moves_the_blocks_down(): void {
    // Step: make the picture with shift 0 and with shift 50.
    const unshifted = createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Pink, hasTwoChoices: false, shiftY: 0 });
    const shifted = createDecisionInsertionPicture({ topColor: PictureColor.Blue, bottomColor: PictureColor.Pink, hasTwoChoices: false, shiftY: 50 });
    // Step: the first block moves from y=88 to y=138.
    assert.match(unshifted, /x="682" y="88"/);
    assert.match(shifted, /x="682" y="138"/);
}
test("test_createDecisionInsertionPicture_shiftY_moves_the_blocks_down", test_createDecisionInsertionPicture_shiftY_moves_the_blocks_down);

function test_createBlockInsertionPicture_has_five_blocks(): void {
    // Step: make the picture.
    const markup = createBlockInsertionPicture(PictureColor.Blue, PictureColor.Green, 0);
    // Step: it has 2 blocks before and 3 blocks after.
    assert.equal(countOccurrences(markup, /<rect/g), 5);
}
test("test_createBlockInsertionPicture_has_five_blocks", test_createBlockInsertionPicture_has_five_blocks);

function test_createAddLeadingStaticPicture_has_one_svg(): void {
    // Step: make the picture.
    const markup = createAddLeadingStaticPicture();
    // Step: it is one svg with 5 blocks.
    assert.match(markup, /^<svg /);
    assert.equal(countOccurrences(markup, /<rect/g), 5);
}
test("test_createAddLeadingStaticPicture_has_one_svg", test_createAddLeadingStaticPicture_has_one_svg);

function test_createConvertToLeadingPicture_has_six_blocks(): void {
    // Step: make the picture.
    const markup = createConvertToLeadingPicture();
    // Step: it is one svg with 3 blocks before and 3 blocks after.
    assert.match(markup, /^<svg /);
    assert.equal(countOccurrences(markup, /<rect/g), 6);
}
test("test_createConvertToLeadingPicture_has_six_blocks", test_createConvertToLeadingPicture_has_six_blocks);

function test_createAddStaticAfterPicture_has_a_dashed_arrow(): void {
    // Step: make the picture.
    const markup = createAddStaticAfterPicture();
    // Step: the green block after has a dashed arrow.
    assert.match(markup, /stroke-dasharray="5 5"/);
}
test("test_createAddStaticAfterPicture_has_a_dashed_arrow", test_createAddStaticAfterPicture_has_a_dashed_arrow);

function test_createAddStandaloneStaticPicture_has_three_blocks(): void {
    // Step: make the picture.
    const markup = createAddStandaloneStaticPicture();
    // Step: it has 1 block before and 2 blocks after.
    assert.equal(countOccurrences(markup, /<rect/g), 3);
}
test("test_createAddStandaloneStaticPicture_has_three_blocks", test_createAddStandaloneStaticPicture_has_three_blocks);

function test_createAddStandaloneDecisionPicture_has_a_diamond_and_two_dashed_arrows(): void {
    // Step: make the picture.
    const markup = createAddStandaloneDecisionPicture();
    // Step: it has one diamond and two dashed arrows.
    assert.equal(countOccurrences(markup, /<polygon/g), 1);
    assert.equal(countOccurrences(markup, /stroke-dasharray="5 5"/g), 2);
}
test("test_createAddStandaloneDecisionPicture_has_a_diamond_and_two_dashed_arrows", test_createAddStandaloneDecisionPicture_has_a_diamond_and_two_dashed_arrows);
