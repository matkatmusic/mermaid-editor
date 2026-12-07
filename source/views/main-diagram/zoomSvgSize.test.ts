import { expect, mock, test } from "bun:test";

function getFakeOutputBox() {
    return { scrollLeft: 100, scrollTop: 50, clientWidth: 200, clientHeight: 100, getBoundingClientRect: getFakeOutputBoxRect };
}

function getFakeOutputBoxRect() {
    return { left: 0 };
}

function getFakeSvgRect() {
    return { left: -100 };
}

function createFakeDomModuleGetter(fakeOutputBox: object) {
    return function getFakeDomModule() {
        return { outputBox: fakeOutputBox };
    };
}

function getFakeStateModule() {
    return { state: { mainZoomPercent: 200 } };
}

async function assertApplyMainZoomKeepsTheViewportCenterOverTheSameSpot() {
    // Scenario: when the svg grows to 800 by 400, the same spot stays at the center.  Steps: the svg is 400 by 200 pixels and the view is scrolled to 100,50.
    const fakeOutputBox = getFakeOutputBox();
    const getFakeDomModule = createFakeDomModuleGetter(fakeOutputBox);
    mock.module("../../app/dom.ts", getFakeDomModule);
    mock.module("../../app/state.ts", getFakeStateModule);
    const zoomSvgSizeModule = await import("./zoomSvgSize.ts");
    const fakeSvg = { style: { width: "400px", height: "200px" }, viewBox: { baseVal: { width: 100, height: 50 } }, getBoundingClientRect: getFakeSvgRect };
    // the zoom runs and keeps the viewport center.
    zoomSvgSizeModule.applySvgZoomKeepingCenter(fakeSvg as never, 4, true);
    // the new scroll is center times the growth minus half the view.  the left scroll is (200 * 2) - 100.
    expect(fakeOutputBox.scrollLeft).toBe(300);
    // the top scroll is (100 * 2) - 50.
    expect(fakeOutputBox.scrollTop).toBe(150);
}

function main(): void {
    test("test_applyMainZoom_keeps_the_viewport_center_over_the_same_spot", assertApplyMainZoomKeepsTheViewportCenterOverTheSameSpot);
}

if (import.meta.main) {
    main();
}
