import { expect, test } from "bun:test";
import { createFakeZoomPage } from "./zoomTestFakes.ts";

function test_a_new_fake_zoom_page_has_no_selected_block(): void {
    expect(createFakeZoomPage().selectedIds).toEqual([]);
}

test("test_a_new_fake_zoom_page_has_no_selected_block", test_a_new_fake_zoom_page_has_no_selected_block);
