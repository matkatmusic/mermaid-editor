import { test } from "node:test";
import assert from "node:assert/strict";
import { getViewBoxSize } from "./svg-view-box.ts";

function assertViewBoxGivesWidthAndHeight(): void {
    // The view box holds four numbers: only the last two are the size.
    assert.deepEqual(getViewBoxSize('<svg viewBox="0 0 120.5 80">'), { width: 120.5, height: 80 });
}
function assertViewBoxKeepsOffsetOutOfSize(): void {
    assert.deepEqual(getViewBoxSize('<svg viewBox="10 20 300 400">'), { width: 300, height: 400 });
}

test("test_the_view_box_gives_the_width_and_height_of_the_svg", assertViewBoxGivesWidthAndHeight);
test("test_the_view_box_size_leaves_out_the_offset", assertViewBoxKeepsOffsetOutOfSize);
