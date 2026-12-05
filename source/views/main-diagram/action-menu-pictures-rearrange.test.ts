import { test } from "node:test";
import assert from "node:assert/strict";
import {
    createDetachPicture,
    createLinkPicture,
    createMergePicture,
    createSwapPicture,
} from "./action-menu-pictures-rearrange.ts";

function countOccurrences(text: string, pattern: RegExp): number {
    return text.match(pattern)?.length ?? 0;
}

test("test_createSwapPicture_has_four_blocks", () => {
    // Step: make the picture.
    const markup = createSwapPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, /<rect/g), 4);
});

test("test_createDetachPicture_has_six_blocks", () => {
    // Step: make the picture.
    const markup = createDetachPicture();
    // Step: three blocks before and three blocks after the detach.
    assert.equal(countOccurrences(markup, /<rect/g), 6);
});

test("test_createMergePicture_has_six_blocks", () => {
    // Step: make the picture.
    const markup = createMergePicture();
    // Step: three blocks before and three blocks after the merge.
    assert.equal(countOccurrences(markup, /<rect/g), 6);
});

test("test_createLinkPicture_has_four_blocks", () => {
    // Step: make the picture.
    const markup = createLinkPicture();
    // Step: two blocks before and two blocks after.
    assert.equal(countOccurrences(markup, /<rect/g), 4);
});
