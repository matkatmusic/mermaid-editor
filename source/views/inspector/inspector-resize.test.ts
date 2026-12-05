import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const fakeNodeInspector = { style: { height: "" }, getBoundingClientRect: () => ({ height: 100 }) };
const fakeOutputBox = { getBoundingClientRect: () => ({ height: 500 }) };
const listenersByEvent: Record<string, (event: any) => void> = {};
const fakeHandle = { addEventListener: (eventName: string, listener: (event: any) => void) => {
    listenersByEvent[`handle:${eventName}`] = listener;
} };

mock.module("../../app/dom.ts", () => ({ nodeInspector: fakeNodeInspector, outputBox: fakeOutputBox }));
globalThis.document = {
    getElementById: () => fakeHandle,
    addEventListener: (eventName: string, listener: (event: any) => void) => {
        listenersByEvent[`document:${eventName}`] = listener;
    },
    removeEventListener: (eventName: string) => {
        delete listenersByEvent[`document:${eventName}`];
    },
} as any;

await import("./inspector-resize.ts");

test("test_dragging_the_handle_up_grows_the_inspector_and_mouseup_stops_the_drag", () => {
    // Scenario: dragging the resize handle upward adds height to the inspector.  Step: mouse down on the handle at y 400.
    listenersByEvent["handle:mousedown"]({ clientY: 400, preventDefault: () => {} });
    // Step: move the mouse up 50 pixels.
    listenersByEvent["document:mousemove"]({ clientY: 350 });
    // Step: the inspector is 150 pixels high.
    assert.equal(fakeNodeInspector.style.height, "150px");
    // Step: mouse up removes the move and up listeners.
    listenersByEvent["document:mouseup"]({});
    assert.equal(listenersByEvent["document:mousemove"], undefined);
    assert.equal(listenersByEvent["document:mouseup"], undefined);
});

test("test_extra_height_is_capped_at_half_of_the_shared_area", () => {
    // Scenario: dragging far up never grows the inspector past half of the shared area.  Step: mouse down then move the mouse up 1000 pixels.
    listenersByEvent["handle:mousedown"]({ clientY: 400, preventDefault: () => {} });
    listenersByEvent["document:mousemove"]({ clientY: -600 });
    // Step: shared height is 600, so the cap is 300 pixels.
    assert.equal(fakeNodeInspector.style.height, "300px");
    listenersByEvent["document:mouseup"]({});
});
