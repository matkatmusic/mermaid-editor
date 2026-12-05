import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const fakeZoomLevel = { textContent: "" };
const fakeZoomInButton = { disabled: false };
const fakeZoomOutButton = { disabled: false };
const fakeZoomResetButton = { disabled: false };
const fakeState = { mainZoomPercent: 100 };

mock.module("../../app/dom.ts", () => ({
    zoomLevel: fakeZoomLevel,
    zoomInBtn: fakeZoomInButton,
    zoomOutBtn: fakeZoomOutButton,
    zoomResetBtn: fakeZoomResetButton,
}));
mock.module("../../app/state.ts", () => ({
    state: fakeState,
    MAX_MAIN_ZOOM: 400,
    MIN_MAIN_ZOOM: 5,
}));

const zoomControls = await import("./zoom-controls.ts");

test("test_updateZoomControls_shows_percent_and_disables_only_reset_at_100", () => {
    // Scenario: at 100 percent, the label shows 100% and only reset is off.
    fakeState.mainZoomPercent = 100;
    zoomControls.updateZoomControls();
    assert.equal(fakeZoomLevel.textContent, "100%");
    assert.equal(fakeZoomInButton.disabled, false);
    assert.equal(fakeZoomOutButton.disabled, false);
    assert.equal(fakeZoomResetButton.disabled, true);
});

test("test_updateZoomControls_disables_zoom_in_at_maximum", () => {
    // Scenario: at the maximum zoom, zoom in is off and zoom out is on.
    fakeState.mainZoomPercent = 400;
    zoomControls.updateZoomControls();
    assert.equal(fakeZoomInButton.disabled, true);
    assert.equal(fakeZoomOutButton.disabled, false);
    assert.equal(fakeZoomResetButton.disabled, false);
});

test("test_updateZoomControls_disables_zoom_out_at_minimum", () => {
    // Scenario: at the minimum zoom, zoom out is off and zoom in is on.
    fakeState.mainZoomPercent = 5;
    zoomControls.updateZoomControls();
    assert.equal(fakeZoomInButton.disabled, false);
    assert.equal(fakeZoomOutButton.disabled, true);
    assert.equal(fakeZoomResetButton.disabled, false);
});
