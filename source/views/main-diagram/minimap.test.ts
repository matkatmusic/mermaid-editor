import { test, mock } from "bun:test";
import assert from "node:assert/strict";

class FakeElement {
    public hidden = true;
    public dataset: Record<string, string> = {};
    public attributes: Record<string, string> = {};
    public listeners: Record<string, Array<() => void>> = {};
    public replaceChildrenCalls = 0;

    public setAttribute(name: string, value: string) {
        this.attributes[name] = value;
    }

    public addEventListener(type: string, listener: () => void) {
        (this.listeners[type] ??= []).push(listener);
    }

    public replaceChildren() {
        this.replaceChildrenCalls += 1;
    }
}

class FakeResizeObserver {
    public observe() {}
}

class MinimapTestHarness {
    private static instance: Promise<MinimapTestHarness> | null = null;

    public readonly fakeElementsById: Record<string, FakeElement> = {};
    public readonly fakeOutputBox = new FakeElement();
    public minimapModule: typeof import("./minimap.ts") | null = null;

    private constructor() {}

    public static getInstance(): Promise<MinimapTestHarness> {
        if (MinimapTestHarness.instance === null) {
            MinimapTestHarness.instance = MinimapTestHarness.createHarness();
        }
        return MinimapTestHarness.instance;
    }

    private static async createHarness(): Promise<MinimapTestHarness> {
        const harness = new MinimapTestHarness();
        function createFakeDomModule() {
            return { diagramBox: { querySelector: () => null }, outputBox: harness.fakeOutputBox };
        }
        function getFakeElementById(id: string) {
            return harness.fakeElementsById[id];
        }
        mock.module("../../app/dom.ts", createFakeDomModule);
        const globalScope = globalThis as unknown as Record<string, unknown>;
        globalScope.document = { getElementById: getFakeElementById };
        globalScope.ResizeObserver = FakeResizeObserver;
        harness.minimapModule = await import("./minimap.ts");
        return harness;
    }

    public resetFakeMinimapPage(): FakeElement {
        for (const id of ["minimap", "minimapDrawing", "minimapShapes", "minimapView", "minimapBtn"]) {
            this.fakeElementsById[id] = new FakeElement();
        }
        return this.fakeElementsById["minimapBtn"];
    }
}

async function assertRenderMinimapInstallsTheButtonClickListenerOnlyOnce() {
    // Scenario: two draws must not add two click listeners.  A fresh page has a closed minimap and a button with no listeners.
    const harness = await MinimapTestHarness.getInstance();
    const button = harness.resetFakeMinimapPage();
    // the map is drawn twice.
    harness.minimapModule!.renderMinimap();
    harness.minimapModule!.renderMinimap();
    // the button holds exactly one click listener.
    assert.equal(button.listeners["click"].length, 1);
}

async function assertClickOnMinimapButtonOpensTheMapAndSecondClickClosesIt() {
    // Scenario: the button toggles the map and keeps its pressed state in step.  A fresh page has a closed minimap.  The first draw installs the click listener.
    const harness = await MinimapTestHarness.getInstance();
    const button = harness.resetFakeMinimapPage();
    const minimap = harness.fakeElementsById["minimap"];
    const shapes = harness.fakeElementsById["minimapShapes"];
    harness.minimapModule!.renderMinimap();
    // the first click opens the map and marks the button pressed.
    button.listeners["click"][0]();
    assert.equal(minimap.hidden, false);
    assert.equal(button.attributes["aria-pressed"], "true");
    // the second click closes the map, marks the button not pressed, and clears the shapes.
    button.listeners["click"][0]();
    assert.equal(minimap.hidden, true);
    assert.equal(button.attributes["aria-pressed"], "false");
    assert.equal(shapes.replaceChildrenCalls, 1);
}

function main() {
    test("test_renderMinimap_installs_the_button_click_listener_only_once", assertRenderMinimapInstallsTheButtonClickListenerOnlyOnce);
    test("test_a_click_on_the_minimap_button_opens_the_map_and_a_second_click_closes_it", assertClickOnMinimapButtonOpensTheMapAndSecondClickClosesIt);
}

if (import.meta.main) {
    main();
}
