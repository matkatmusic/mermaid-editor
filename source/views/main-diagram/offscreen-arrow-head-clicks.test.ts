import { expect, mock, test } from "bun:test";

interface FakeClicksDom {
    clickListeners: ((event: unknown) => void)[];
    scrolledElementSelectors: string[];
}

function createFakeDiagramBox(scrolledElementSelectors: string[]) {
    const fakeLinkPath = { id: "L_A_B_0" };
    function findFakeElement(selector: string) {
        const isLinkPathSelector = selector.startsWith("path.flowchart-link");
        if (isLinkPathSelector)
            return fakeLinkPath;
        return { scrollIntoView: () => scrolledElementSelectors.push(selector) };
    }
    return { querySelector: findFakeElement };
}

function createFakeDomModule(fakeClicksDom: FakeClicksDom) {
    function addFakeClickListener(_type: string, listener: (event: unknown) => void) {
        fakeClicksDom.clickListeners.push(listener);
    }
    const diagramBox = createFakeDiagramBox(fakeClicksDom.scrolledElementSelectors);
    return { codeBox: { value: "" }, diagramBox, outputBox: { addEventListener: addFakeClickListener } };
}

function createFakeEditorGraphModule() {
    function getFakeEditorGraph() {
        return { allEdges: [{ from: "A", to: "B" }] };
    }
    return { getEditorGraph: getFakeEditorGraph };
}

function createFakeSubgraphLineModule() {
    function listFakeSubgraphIds() {
        return new Set<string>();
    }
    return { listSubgraphIds: listFakeSubgraphIds };
}

function createFakeRenderHelpersModule() {
    function getFakeEdgeEnds() {
        return ["A", "B"];
    }
    return { getEdgeEnds: getFakeEdgeEnds };
}

function createFakeKeyNamesModule(isCommandKeyDown: boolean) {
    function isFakeCommandKeyHeld() {
        return isCommandKeyDown;
    }
    return { isCommandKeyHeld: isFakeCommandKeyHeld };
}

function installDomMocks(fakeClicksDom: FakeClicksDom, isCommandKeyDown: boolean) {
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakeClicksDom));
    mock.module("../../model/editor-graph.ts", createFakeEditorGraphModule);
    mock.module("../../model/editor-subgraph-line.ts", createFakeSubgraphLineModule);
    mock.module("./render-helpers.ts", createFakeRenderHelpersModule);
    mock.module("../../model/key-names.ts", createFakeKeyNamesModule.bind(null, isCommandKeyDown));
}

async function loadAndInstallClicks(isCommandKeyDown: boolean) {
    const fakeClicksDom: FakeClicksDom = { clickListeners: [], scrolledElementSelectors: [] };
    installDomMocks(fakeClicksDom, isCommandKeyDown);
    const { installOffscreenArrowHeadClickListeners } = await import("./offscreen-arrow-head-clicks.ts");
    installOffscreenArrowHeadClickListeners();
    return fakeClicksDom;
}

function createClickOnArrowHead() {
    const stopPropagationCalls: number[] = [];
    const arrowHead = { getAttribute: () => "edge-0" };
    function findClosestFakeElement(selector: string) {
        if (selector === ".offscreen-arrow-head")
            return arrowHead;
        return null;
    }
    function addStopPropagationCall() {
        stopPropagationCalls.push(1);
    }
    return { target: { closest: findClosestFakeElement }, stopPropagationCalls, stopPropagation: addStopPropagationCall };
}

async function assertPlainClickOnArrowHeadScrollsToEndBlock() {
    // Scenario: a plain click on an off-screen arrow head scrolls to the end block of the arrow.  load the module with command key up, and install the two click listeners.
    const { clickListeners, scrolledElementSelectors } = await loadAndInstallClicks(false);
    expect(clickListeners.length).toBe(2);
    // click on an arrow head.
    const click = createClickOnArrowHead();
    for (const listener of clickListeners)
        listener(click);
    // the page scrolls to the end block "B" once, and the click stops before the other click handlers.
    expect(scrolledElementSelectors).toEqual(['[id*="flowchart-B-"]']);
    expect(click.stopPropagationCalls.length).toBe(1);
}

async function assertCommandClickOnArrowHeadScrollsToStartBlock() {
    // Scenario: a command click on an off-screen arrow head scrolls to the start block of the arrow.  load the module with command key down, and install the two click listeners.
    const { clickListeners, scrolledElementSelectors } = await loadAndInstallClicks(true);
    // click on an arrow head.
    const click = createClickOnArrowHead();
    for (const listener of clickListeners)
        listener(click);
    // the page scrolls to the start block "A" once, and the click stops before the other click handlers.
    expect(scrolledElementSelectors).toEqual(['[id*="flowchart-A-"]']);
    expect(click.stopPropagationCalls.length).toBe(1);
}

test("test_plain_click_on_offscreen_arrow_head_scrolls_to_end_block", assertPlainClickOnArrowHeadScrollsToEndBlock);
test("test_command_click_on_offscreen_arrow_head_scrolls_to_start_block", assertCommandClickOnArrowHeadScrollsToStartBlock);
