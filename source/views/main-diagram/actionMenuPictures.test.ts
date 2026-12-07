import { test } from "node:test";
import assert from "node:assert/strict";
import { getActionMenuPictures } from "./actionMenuPictures.ts";

function test_getActionMenuPictures_has_eighteen_pictures() {
    // Step: get the pictures.
    const pictures = getActionMenuPictures();
    // Step: there are 18, one for each menu action.
    assert.equal(Object.keys(pictures).length, 18);
}
test("test_getActionMenuPictures_has_eighteen_pictures", test_getActionMenuPictures_has_eighteen_pictures);

function test_getActionMenuPictures_every_picture_is_a_complete_svg_element() {
    // Step: get the pictures.
    const pictures = getActionMenuPictures();
    for (const markup of Object.values(pictures)) {
        // Step: each picture starts and ends as an svg element.
        assert.match(markup, /^<svg /);
        assert.match(markup, /<\/svg>$/);
    }
}
test("test_getActionMenuPictures_every_picture_is_a_complete_svg_element", test_getActionMenuPictures_every_picture_is_a_complete_svg_element);
