import { expect, test } from "bun:test";
import { createFakeZoomPage } from "./zoomTestFakes.ts";

function assertNewFakeZoomPageHasNoSelectedBlock(): void {
    expect(createFakeZoomPage().selectedIds).toEqual([]);
}

test("test_a_new_fake_zoom_page_has_no_selected_block", assertNewFakeZoomPageHasNoSelectedBlock);
