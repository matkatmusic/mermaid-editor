import { test } from "node:test";
import assert from "node:assert/strict";
import { installPhoneResizeHandle } from "./phone-resize.ts";

type MouseListener = (event: MouseEvent) => void;

interface FakePhoneDom {
    documentListeners: Record<string, MouseListener>;
    handleListeners: Record<string, MouseListener>;
    resizeEvents: string[];
    phoneWorkspace: { style: { width: string } };
    restoreGlobals: () => void;
}

function createFakeListenerStore(): { listeners: Record<string, MouseListener>; addEventListener: (name: string, listener: MouseListener) => void } {
    const listeners: Record<string, MouseListener> = {};
    function addEventListener(name: string, listener: MouseListener): void {
        listeners[name] = listener;
    }
    return { listeners, addEventListener };
}

function createFakePhoneDom(): FakePhoneDom {
    const documentStore = createFakeListenerStore();
    const handleStore = createFakeListenerStore();
    const resizeEvents: string[] = [];
    const phoneWorkspace = { style: { width: "" }, getBoundingClientRect: () => ({ width: 400 }) };
    const phoneResizeHandle = { addEventListener: handleStore.addEventListener };
    const getElementById = (id: string) => (id === "phoneWorkspace" ? phoneWorkspace : phoneResizeHandle);
    const removeEventListener = (name: string) => delete documentStore.listeners[name];
    const fakeDocument = { getElementById, addEventListener: documentStore.addEventListener, removeEventListener };
    const fakeWindow = { dispatchEvent: (event: Event) => resizeEvents.push(event.type) };
    const restoreGlobals = setFakeGlobals(fakeDocument, fakeWindow);
    return { documentListeners: documentStore.listeners, handleListeners: handleStore.listeners, resizeEvents, phoneWorkspace, restoreGlobals };
}

function setFakeGlobals(fakeDocument: object, fakeWindow: object): () => void {
    const realDocument = Reflect.get(globalThis, "document");
    const realWindow = Reflect.get(globalThis, "window");
    Reflect.set(globalThis, "document", fakeDocument);
    Reflect.set(globalThis, "window", fakeWindow);
    return function resetGlobals(): void {
        Reflect.set(globalThis, "document", realDocument);
        Reflect.set(globalThis, "window", realWindow);
    };
}

function createFakeMouseEvent(clientX: number): MouseEvent {
    return { clientX, preventDefault: () => {} } as unknown as MouseEvent;
}

function assert_dragLeftWidensWorkspaceAndMouseUpStopsDrag(): void {
    // Scenario: dragging the handle 50 pixels left makes the workspace 50 pixels wider and fires one resize event.
    const fake = createFakePhoneDom();
    installPhoneResizeHandle();
    fake.handleListeners["mousedown"](createFakeMouseEvent(500));
    fake.documentListeners["mousemove"](createFakeMouseEvent(450));
    assert.equal(fake.phoneWorkspace.style.width, "450px");
    assert.deepEqual(fake.resizeEvents, ["resize"]);
    // Releasing the mouse removes both drag listeners.
    fake.documentListeners["mouseup"](createFakeMouseEvent(450));
    assert.deepEqual(Object.keys(fake.documentListeners), []);
    fake.restoreGlobals();
}

test("test_phoneResize_drag_changes_workspace_width_and_stops_on_mouseup", assert_dragLeftWidensWorkspaceAndMouseUpStopsDrag);
