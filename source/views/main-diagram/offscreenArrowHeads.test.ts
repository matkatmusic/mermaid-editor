import { expect, mock, test } from "bun:test";

interface FakeHeadsDom {
    outputBoxListenerTypes: string[];
    windowListenerTypes: string[];
    clickInstallCount: number[];
    removedHeadCount: number[];
    insertedHeads: unknown[];
}

function createFakePath(insertedHeads: unknown[]) {
    const attributes: Record<string, string> = { "marker-end": "url(#arrow-end)" };
    return {
        getAttribute: (name: string) => attributes[name] ?? null,
        getBoundingClientRect: () => ({}),
        getScreenCTM: () => ({}),
        getTotalLength: () => 100,
        after: (head: unknown) => insertedHeads.push(head),
    };
}

function createFakeDomModule(fakeHeadsDom: FakeHeadsDom) {
    const fakePath = createFakePath(fakeHeadsDom.insertedHeads);
    const fakeOldHead = { remove: () => fakeHeadsDom.removedHeadCount.push(1) };
    function listFakeElements(selector: string) {
        if (selector === ".offscreen-arrow-head")
            return [fakeOldHead];
        return [fakePath];
    }
    const diagramBox = { querySelectorAll: listFakeElements, querySelector: () => ({}) };
    const outputBox = { addEventListener: (type: string) => fakeHeadsDom.outputBoxListenerTypes.push(type) };
    return { diagramBox, outputBox };
}

function createFakeGeometryModule(isEndPointVisible: boolean) {
    return {
        getVisibleArea: () => ({}),
        isRectOverlappingArea: () => true,
        getScreenPointAtLength: () => ({}),
        isPointInArea: () => isEndPointVisible,
        findLastVisibleLength: () => 40,
    };
}

function createFakeHeadElementModule() {
    return { buildArrowHead: () => "fake-head" };
}

function createFakeClicksModule(fakeHeadsDom: FakeHeadsDom) {
    return { installOffscreenArrowHeadClickListeners: () => fakeHeadsDom.clickInstallCount.push(1) };
}

async function loadHeadsModule(isEndPointVisible: boolean) {
    const fakeHeadsDom: FakeHeadsDom = { outputBoxListenerTypes: [], windowListenerTypes: [], clickInstallCount: [], removedHeadCount: [], insertedHeads: [] };
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakeHeadsDom));
    mock.module("./offscreenArrowGeometry.ts", createFakeGeometryModule.bind(null, isEndPointVisible));
    mock.module("./offscreenArrowHeadElement.ts", createFakeHeadElementModule);
    mock.module("./offscreenArrowHeadClicks.ts", createFakeClicksModule.bind(null, fakeHeadsDom));
    globalThis.CSS = { escape: (text: string) => text } as typeof CSS;
    globalThis.window = { addEventListener: (type: string) => fakeHeadsDom.windowListenerTypes.push(type) } as unknown as typeof globalThis.window;
    const heads = await import("./offscreenArrowHeads.ts");
    return { heads, fakeHeadsDom };
}

async function test_updateOffscreenArrowHeads_adds_one_head_after_a_path_whose_end_is_off_screen() {
    // Scenario: an old head is removed, and a path with an off-screen end gets one new head.
    // load the module with the path end point off screen.
    const { heads, fakeHeadsDom } = await loadHeadsModule(false);
    // update the heads.
    heads.updateOffscreenArrowHeads();
    // the old head is removed once, and one new head is put after the path.
    expect(fakeHeadsDom.removedHeadCount.length).toBe(1);
    expect(fakeHeadsDom.insertedHeads).toEqual(["fake-head"]);
}
test("test_updateOffscreenArrowHeads_adds_one_head_after_a_path_whose_end_is_off_screen", test_updateOffscreenArrowHeads_adds_one_head_after_a_path_whose_end_is_off_screen);

async function test_updateOffscreenArrowHeads_adds_no_head_when_the_path_end_is_visible() {
    // Scenario: a path whose end point is on screen gets no extra head.
    // load the module with the path end point on screen.
    const { heads, fakeHeadsDom } = await loadHeadsModule(true);
    // update the heads.
    heads.updateOffscreenArrowHeads();
    // no head is put after the path.
    expect(fakeHeadsDom.insertedHeads).toEqual([]);
}
test("test_updateOffscreenArrowHeads_adds_no_head_when_the_path_end_is_visible", test_updateOffscreenArrowHeads_adds_no_head_when_the_path_end_is_visible);

async function test_installOffscreenArrowHeads_listens_to_scroll_resize_and_clicks() {
    // Scenario: install starts the click listeners, the scroll listener, and the resize listener.  load the module, then install.
    const { heads, fakeHeadsDom } = await loadHeadsModule(false);
    heads.installOffscreenArrowHeads();
    // the click listeners start once, the output box listens to scroll, and the window listens to resize.
    expect(fakeHeadsDom.clickInstallCount.length).toBe(1);
    expect(fakeHeadsDom.outputBoxListenerTypes).toEqual(["scroll"]);
    expect(fakeHeadsDom.windowListenerTypes).toEqual(["resize"]);
}
test("test_installOffscreenArrowHeads_listens_to_scroll_resize_and_clicks", test_installOffscreenArrowHeads_listens_to_scroll_resize_and_clicks);
