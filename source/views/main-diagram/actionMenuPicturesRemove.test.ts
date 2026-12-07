import { test } from "node:test";
import assert from "node:assert/strict";
import {
    createAddChoicePicture,
    createRemoveAndDelinkPicture,
    createRemoveAndDisconnectPicture,
    createRemoveChoicePicture,
    createRemoveChoicesPicture,
} from "./actionMenuPicturesRemove.ts";

function test_every_remove_picture_is_a_complete_svg_element() {
    const pictureFunctions = [
        createRemoveChoicesPicture,
        createRemoveChoicePicture,
        createAddChoicePicture,
        createRemoveAndDisconnectPicture,
        createRemoveAndDelinkPicture,
    ];
    // Step: make each picture.
    for (const createPictureMarkup of pictureFunctions) {
        const markup = createPictureMarkup();
        // Step: each picture starts and ends as an svg element.
        assert.match(markup, /^<svg /);
        assert.match(markup, /<\/svg>$/);
    }
}
test("test_every_remove_picture_is_a_complete_svg_element", test_every_remove_picture_is_a_complete_svg_element);

function test_createRemoveAndDisconnectPicture_has_five_blocks() {
    // Step: make the picture.
    const markup = createRemoveAndDisconnectPicture();
    // Step: it has 3 blocks before and 2 blocks after.
    assert.equal(markup.match(/<rect/g)?.length, 5);
}
test("test_createRemoveAndDisconnectPicture_has_five_blocks", test_createRemoveAndDisconnectPicture_has_five_blocks);

function test_createRemoveAndDelinkPicture_has_five_blocks() {
    // Step: make the picture.
    const markup = createRemoveAndDelinkPicture();
    // Step: it has 3 blocks before and 2 blocks after.
    assert.equal(markup.match(/<rect/g)?.length, 5);
}
test("test_createRemoveAndDelinkPicture_has_five_blocks", test_createRemoveAndDelinkPicture_has_five_blocks);
