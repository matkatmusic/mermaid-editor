import { test } from "node:test";
import assert from "node:assert/strict";
import { getFilteredRouteViewMarkup, getViewOptionsMenuMarkup } from "./headerBarViewAndHintMarkup.ts";
import { DEFAULT_DRAWER_FONT_SIZE_PX } from "../../model/editor-types.ts";
import { buildFontSizeOptions } from "./headerBarFontSizeOptions.ts";

function assertViewOptionsMenuHoldsDrawerFontSizeOptions(): void {
    // Scenario: the Options menu lets the reader set the drawer font size.
    const markup = getViewOptionsMenuMarkup();
    // Step: the drawer select holds the options with the default size.
    assert.ok(markup.includes(`<select id="drawerFontSizeSelect">${buildFontSizeOptions(DEFAULT_DRAWER_FONT_SIZE_PX)}</select>`));
}

function assertFilteredRouteViewControlsStartHidden(): void {
    // Scenario: the path controls show only for a filtered view.
    const markup = getFilteredRouteViewMarkup();
    // Step: the controls start hidden.
    assert.ok(markup.includes('<span id="filteredRouteViewControls" hidden>'));
}

test("test_view_options_menu_holds_the_drawer_font_size_options", assertViewOptionsMenuHoldsDrawerFontSizeOptions);
test("test_filtered_route_view_controls_start_hidden", assertFilteredRouteViewControlsStartHidden);
