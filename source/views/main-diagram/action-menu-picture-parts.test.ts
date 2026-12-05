import { test } from "node:test";
import assert from "node:assert/strict";
import { PictureColor, createBlock, createDiamond, createDownArrow, createPicture } from "./action-menu-picture-parts.ts";

function verifyBlockHasPlaceSizeAndFill(): void {
    // Step: make a green block at 10,20.
    const markup = createBlock(10, 20, PictureColor.Green);
    // Step: the rect has the place, the size, and the green fill.
    assert.match(markup, /x="10" y="20" width="76" height="23"/);
    assert.match(markup, /fill="var\(--pic-green, #4f9a52\)"/);
}

function verifyDiamondHasFourPointsAroundCenter(): void {
    // Step: make a blue diamond with center 100,50.
    const markup = createDiamond(100, 50, PictureColor.Blue);
    // Step: the points are left, top, right, bottom of the center.
    assert.match(markup, /points="71,50 100,22 129,50 100,78"/);
}

function verifyOnlyDashedArrowHasDashAttribute(): void {
    // Step: make one solid and one dashed arrow.
    const solid = createDownArrow(5, 0, 30);
    const dashed = createDownArrow(5, 0, 30, true);
    // Step: only the dashed arrow has the dash attribute.
    assert.doesNotMatch(solid, /stroke-dasharray/);
    assert.match(dashed, /stroke-dasharray="5 5"/);
}

function verifyPictureMovesPartsToMiddle(): void {
    // Step: make a picture for a box that starts at 0,0 and is 100 wide and 20 high.
    const markup = createPicture({ left: 0, top: 0, right: 100, bottom: 20 }, ["<a/>", "<b/>"]);
    // Step: the shift is (400-100)/2 and (220-20)/2, and the parts are joined.
    assert.match(markup, /viewBox="0 0 400 220"/);
    assert.match(markup, /translate\(150 100\)"><a\/><b\/>/);
}

test("test_createBlock_draws_a_rect_at_the_given_place_with_the_color_fill", verifyBlockHasPlaceSizeAndFill);
test("test_createDiamond_draws_four_points_around_the_center", verifyDiamondHasFourPointsAroundCenter);
test("test_createDownArrow_dashed_arrow_has_the_dash_attribute", verifyOnlyDashedArrowHasDashAttribute);
test("test_createPicture_moves_the_parts_to_the_middle_of_the_view_box", verifyPictureMovesPartsToMiddle);
