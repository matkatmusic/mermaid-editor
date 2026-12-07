import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeZoomObjects {
    fakeZoomLevel: { textContent: string };
    fakeZoomInButton: { disabled: boolean };
    fakeZoomOutButton: { disabled: boolean };
    fakeZoomResetButton: { disabled: boolean };
    fakeState: { mainZoomPercent: number };
}

function createFakeZoomObjects(): FakeZoomObjects {
    return {
        fakeZoomLevel: { textContent: "" },
        fakeZoomInButton: { disabled: false },
        fakeZoomOutButton: { disabled: false },
        fakeZoomResetButton: { disabled: false },
        fakeState: { mainZoomPercent: 100 },
    };
}

function createFakeDomModule(fakes: FakeZoomObjects) {
    return {
        zoomLevel: fakes.fakeZoomLevel,
        zoomInBtn: fakes.fakeZoomInButton,
        zoomOutBtn: fakes.fakeZoomOutButton,
        zoomResetBtn: fakes.fakeZoomResetButton,
    };
}

function createFakeStateModule(fakes: FakeZoomObjects) {
    return {
        // state: fakes.fakeState,
        getState: () => fakes.fakeState,
        // MAX_MAIN_ZOOM: 400,
        getMaxMainZoom: () => 400,
        // MIN_MAIN_ZOOM: 5,
        getMinMainZoom: () => 5,
    };
}

async function assertUpdateZoomControlsShowsPercentAndDisablesOnlyResetAt100(fakes: FakeZoomObjects) {
    // Scenario: at 100 percent, the label shows 100% and only reset is off.
    const zoomControls = await import("./zoomControls.ts");
    fakes.fakeState.mainZoomPercent = 100;
    zoomControls.updateZoomControls();
    assert.equal(fakes.fakeZoomLevel.textContent, "100%");
    assert.equal(fakes.fakeZoomInButton.disabled, false);
    assert.equal(fakes.fakeZoomOutButton.disabled, false);
    assert.equal(fakes.fakeZoomResetButton.disabled, true);
}

async function assertUpdateZoomControlsDisablesZoomInAtMaximum(fakes: FakeZoomObjects) {
    // Scenario: at the maximum zoom, zoom in is off and zoom out is on.
    const zoomControls = await import("./zoomControls.ts");
    fakes.fakeState.mainZoomPercent = 400;
    zoomControls.updateZoomControls();
    assert.equal(fakes.fakeZoomInButton.disabled, true);
    assert.equal(fakes.fakeZoomOutButton.disabled, false);
    assert.equal(fakes.fakeZoomResetButton.disabled, false);
}

async function assertUpdateZoomControlsDisablesZoomOutAtMinimum(fakes: FakeZoomObjects) {
    // Scenario: at the minimum zoom, zoom out is off and zoom in is on.
    const zoomControls = await import("./zoomControls.ts");
    fakes.fakeState.mainZoomPercent = 5;
    zoomControls.updateZoomControls();
    assert.equal(fakes.fakeZoomInButton.disabled, false);
    assert.equal(fakes.fakeZoomOutButton.disabled, true);
    assert.equal(fakes.fakeZoomResetButton.disabled, false);
}

function main() {
    const fakes = createFakeZoomObjects();
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakes));
    mock.module("../../app/state.ts", createFakeStateModule.bind(null, fakes));
    test("test_updateZoomControls_shows_percent_and_disables_only_reset_at_100", assertUpdateZoomControlsShowsPercentAndDisablesOnlyResetAt100.bind(null, fakes));
    test("test_updateZoomControls_disables_zoom_in_at_maximum", assertUpdateZoomControlsDisablesZoomInAtMaximum.bind(null, fakes));
    test("test_updateZoomControls_disables_zoom_out_at_minimum", assertUpdateZoomControlsDisablesZoomOutAtMinimum.bind(null, fakes));
}

if (import.meta.main) {
    main();
}
