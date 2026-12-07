import { test } from "node:test";
import assert from "node:assert/strict";
import {
    createDetachPicture,
    createLinkPicture,
    createMergePicture,
    createSwapPicture,
} from "./actionMenuPicturesRearrange.ts";

const rectPattern = /<rect/g;

function countOccurrences(text: string, pattern: RegExp): number {
    const matches = text.match(pattern);
    const hasMatches = matches !== null;
    if (hasMatches) {
        return matches.length;
    }
    return 0;
}

function checkSwapPictureHasFourBlocks(): void {
    // Step: make the picture.
    const markup = createSwapPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, rectPattern), 4);
}

function checkDetachPictureHasSixBlocks(): void {
    // Step: make the picture.
    const markup = createDetachPicture();
    // Step: three blocks before and three blocks after the detach.
    assert.equal(countOccurrences(markup, rectPattern), 6);
}

function checkMergePictureHasSixBlocks(): void {
    // Step: make the picture.
    const markup = createMergePicture();
    // Step: three blocks before and three blocks after the merge.
    assert.equal(countOccurrences(markup, rectPattern), 6);
}

function checkLinkPictureHasFourBlocks(): void {
    // Step: make the picture.
    const markup = createLinkPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, rectPattern), 4);
}

test("test_createSwapPicture_has_four_blocks", checkSwapPictureHasFourBlocks);
test("test_createDetachPicture_has_six_blocks", checkDetachPictureHasSixBlocks);
test("test_createMergePicture_has_six_blocks", checkMergePictureHasSixBlocks);
test("test_createLinkPicture_has_four_blocks", checkLinkPictureHasFourBlocks);
