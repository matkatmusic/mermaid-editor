import { test, mock } from "bun:test";
import assert from "node:assert/strict";

type FakeListener = (event: unknown) => void;

class FakeInspectorDom {
    private static readonly instance: FakeInspectorDom = new FakeInspectorDom();
    public readonly nodeInspector = { style: { height: "" }, getBoundingClientRect: () => ({ height: 100 }) };
    public readonly outputBox = { getBoundingClientRect: () => ({ height: 500 }) };
    public readonly listenersByEvent: Record<string, FakeListener> = {};
    public readonly handle = {
        addEventListener: (eventName: string, listener: FakeListener) => {
            this.listenersByEvent[`handle:${eventName}`] = listener;
        },
    };

    private constructor() {}

    public static getInstance(): FakeInspectorDom {
        return FakeInspectorDom.instance;
    }
}

function createFakeDomModule() {
    const fakeDom = FakeInspectorDom.getInstance();
    return { nodeInspector: fakeDom.nodeInspector, outputBox: fakeDom.outputBox };
}

async function loadInspectorResizeWithFakeDom() {
    const fakeDom = FakeInspectorDom.getInstance();
    mock.module("../../app/dom.ts", createFakeDomModule);
    globalThis.document = {
        getElementById: () => fakeDom.handle,
        addEventListener: (eventName: string, listener: FakeListener) => {
            fakeDom.listenersByEvent[`document:${eventName}`] = listener;
        },
        removeEventListener: (eventName: string) => {
            delete fakeDom.listenersByEvent[`document:${eventName}`];
        },
    } as unknown as Document;
    await import("./inspectorResize.ts");
    return fakeDom;
}

async function assertDraggingTheHandleUpGrowsTheInspectorAndMouseupStopsTheDrag() {
    // Scenario: dragging the resize handle upward adds height to the inspector.
    const fakeDom = await loadInspectorResizeWithFakeDom();
    // Step: mouse down on the handle at y 400.
    fakeDom.listenersByEvent["handle:mousedown"]({ clientY: 400, preventDefault: () => {} });
    // Step: move the mouse up 50 pixels.
    fakeDom.listenersByEvent["document:mousemove"]({ clientY: 350 });
    // Step: the inspector is 150 pixels high.
    assert.equal(fakeDom.nodeInspector.style.height, "150px");
    // Step: mouse up removes the move and up listeners.
    fakeDom.listenersByEvent["document:mouseup"]({});
    assert.equal(fakeDom.listenersByEvent["document:mousemove"], undefined);
    assert.equal(fakeDom.listenersByEvent["document:mouseup"], undefined);
}

async function assertExtraHeightIsCappedAtHalfOfTheSharedArea() {
    // Scenario: dragging far up never grows the inspector past half of the shared area.
    const fakeDom = await loadInspectorResizeWithFakeDom();
    // Step: mouse down on the handle at y 400.
    fakeDom.listenersByEvent["handle:mousedown"]({ clientY: 400, preventDefault: () => {} });
    // Step: move the mouse up 1000 pixels.
    fakeDom.listenersByEvent["document:mousemove"]({ clientY: -600 });
    // Step: shared height is 600, so the cap is 300 pixels.
    assert.equal(fakeDom.nodeInspector.style.height, "300px");
    fakeDom.listenersByEvent["document:mouseup"]({});
}

function main(): void {
    test("test_dragging_the_handle_up_grows_the_inspector_and_mouseup_stops_the_drag", assertDraggingTheHandleUpGrowsTheInspectorAndMouseupStopsTheDrag);
    test("test_extra_height_is_capped_at_half_of_the_shared_area", assertExtraHeightIsCappedAtHalfOfTheSharedArea);
}

if (import.meta.main) {
    main();
}
