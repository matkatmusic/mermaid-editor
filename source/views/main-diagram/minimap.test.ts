import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeElement {
    hidden: boolean;
    dataset: Record<string, string>;
    attributes: Record<string, string>;
    listeners: Record<string, Array<() => void>>;
    replaceChildrenCalls: number;
    setAttribute: (name: string, value: string) => void;
    addEventListener: (type: string, listener: () => void) => void;
    replaceChildren: () => void;
}

function makeFakeElement(): FakeElement {
    const element: FakeElement = {
        hidden: true,
        dataset: {},
        attributes: {},
        listeners: {},
        replaceChildrenCalls: 0,
        setAttribute: (name, value) => {
            element.attributes[name] = value;
        },
        addEventListener: (type, listener) => {
            (element.listeners[type] ??= []).push(listener);
        },
        replaceChildren: () => {
            element.replaceChildrenCalls += 1;
        },
    };
    return element;
}

const fakeElementsById: Record<string, FakeElement> = {};
const fakeOutputBox = makeFakeElement();

mock.module("../../app/dom.ts", () => ({ diagramBox: { querySelector: () => null }, outputBox: fakeOutputBox }));

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.document = { getElementById: (id: string) => fakeElementsById[id] };
globalScope.ResizeObserver = class {
    observe() {}
};

const minimapModule = await import("./minimap.ts");

function resetFakeMinimapPage(): FakeElement {
    for (const id of ["minimap", "minimapDrawing", "minimapShapes", "minimapView", "minimapBtn"]) {
        fakeElementsById[id] = makeFakeElement();
    }
    return fakeElementsById["minimapBtn"];
}

test("test_renderMinimap_installs_the_button_click_listener_only_once", () => {
    // Scenario: two draws must not add two click listeners to the button.  Steps: a fresh page has a closed minimap and a button with no listeners.
    const button = resetFakeMinimapPage();
    // the map is drawn twice.
    minimapModule.renderMinimap();
    minimapModule.renderMinimap();
    // the button holds exactly one click listener.
    assert.equal(button.listeners["click"].length, 1);
});

test("test_a_click_on_the_minimap_button_opens_the_map_and_a_second_click_closes_it", () => {
    // Scenario: the button toggles the map and keeps its pressed state in step.  Steps: a fresh page has a closed minimap and the first draw installs the click listener.
    const button = resetFakeMinimapPage();
    const minimap = fakeElementsById["minimap"];
    const shapes = fakeElementsById["minimapShapes"];
    minimapModule.renderMinimap();
    // the first click opens the map and marks the button pressed.
    button.listeners["click"][0]();
    assert.equal(minimap.hidden, false);
    assert.equal(button.attributes["aria-pressed"], "true");
    // the second click closes the map, marks the button not pressed, and clears the shapes.
    button.listeners["click"][0]();
    assert.equal(minimap.hidden, true);
    assert.equal(button.attributes["aria-pressed"], "false");
    assert.equal(shapes.replaceChildrenCalls, 1);
});
