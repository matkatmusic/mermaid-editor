import { test } from "node:test";
import assert from "node:assert/strict";
import {
    // createDetachPicture,
    createLinkPicture,
    createMergePicture,
    createSwapPicture,
} from "./actionMenuPicturesRearrange.ts";

function getRectPattern(): RegExp {
    return /<rect/g;
}

function countOccurrences(text: string, pattern: RegExp): number {
    const matches = text.match(pattern);
    const hasMatches = matches !== null;
    if (hasMatches) {
        return matches.length;
    }
    return 0;
}

function assertSwapPictureHasFourBlocks(): void {
    // Step: make the picture.
    const markup = createSwapPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, getRectPattern()), 4);
}

// function assertDetachPictureHasSixBlocks(): void {
//     // Step: make the picture.
//     const markup = createDetachPicture();
//     // Step: three blocks before and three blocks after the detach.
//     assert.equal(countOccurrences(markup, getRectPattern()), 6);
// }

function assertMergePictureHasSixBlocks(): void {
    // Step: make the picture.
    const markup = createMergePicture();
    // Step: three blocks before and three blocks after the merge.
    assert.equal(countOccurrences(markup, getRectPattern()), 6);
}

function assertLinkPictureHasFourBlocks(): void {
    // Step: make the picture.
    const markup = createLinkPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, getRectPattern()), 4);
}

test("test_createSwapPicture_has_four_blocks", assertSwapPictureHasFourBlocks);
// test("test_createDetachPicture_has_six_blocks", assertDetachPictureHasSixBlocks);
test("test_createMergePicture_has_six_blocks", assertMergePictureHasSixBlocks);
test("test_createLinkPicture_has_four_blocks", assertLinkPictureHasFourBlocks);
