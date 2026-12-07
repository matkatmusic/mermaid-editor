interface FakeElement { id: string; classNames: Set<string>; classList: { add: (name: string) => void; remove: (name: string) => void } }

class FakeDomHarness {
    private static instance: FakeDomHarness | null = null;
    public readonly diagramElements: FakeElement[] = [];
    public readonly multiSelectBadge = { hidden: true, textContent: "" };

    private constructor() {}

    public static getInstance(): FakeDomHarness {
        if (FakeDomHarness.instance === null) {
            FakeDomHarness.instance = new FakeDomHarness();
        }
        return FakeDomHarness.instance;
    }
}

function isFakeElementMatchingSelector(el: FakeElement, selector: string): boolean {
    const idContains = selector.match(/^\[id\*="(.*)"\]$/);
    if (idContains)
        return el.id.includes(idContains[1]);
    const idEndsWith = selector.match(/^g\.cluster\[id\$="(.*)"\]$/);
    if (idEndsWith)
        return el.id.startsWith("cluster") && el.id.endsWith(idEndsWith[1]);
    return el.classNames.has(selector.replace(/^\./, ""));
}

function collectMatchingElements(selector: string): FakeElement[] {
    const harness = FakeDomHarness.getInstance();
    const matchingElements: FakeElement[] = [];
    for (const el of harness.diagramElements) {
        const isMatching = isFakeElementMatchingSelector(el, selector);
        if (isMatching) {
            matchingElements.push(el);
        }
    }
    return matchingElements;
}

function findFirstMatchingElement(selector: string): FakeElement | null {
    const harness = FakeDomHarness.getInstance();
    for (const el of harness.diagramElements) {
        const isMatching = isFakeElementMatchingSelector(el, selector);
        if (isMatching) {
            return el;
        }
    }
    return null;
}

export function createFakeDomModule() {
    const harness = FakeDomHarness.getInstance();
    return {
        codeBox: { value: "" },
        errorBox: {},
        errorLog: {},
        multiSelectBadge: harness.multiSelectBadge,
        diagramBox: {
            querySelectorAll: collectMatchingElements,
            querySelector: findFirstMatchingElement,
        },
    };
}

function renderNothing() {}

export function createFakeErrorLineLinksModule() {
    return { renderErrorMessageWithLineLinks: renderNothing };
}

export async function loadRenderHelpersWithFakeDom() {
    const harness = FakeDomHarness.getInstance();
    const renderHelpers = await import("./renderHelpers.ts");
    // const { state } = await import("../../app/state.ts");
    const { getState } = await import("../../app/state.ts");
    const state = getState();
    return { renderHelpers, state, harness };
}

export function createFakeElement(id: string, classNames: string[] = []): FakeElement {
    const el: FakeElement = {
        id,
        classNames: new Set(classNames),
        classList: { add: (name) => {
            el.classNames.add(name);
        }, remove: (name) => {
            el.classNames.delete(name);
        } },
    };
    return el;
}

export function addFakeDiagramElement(harness: FakeDomHarness, id: string, classNames: string[] = []): FakeElement {
    const el = createFakeElement(id, classNames);
    harness.diagramElements.push(el);
    return el;
}

export function resetSelectionState(harness: FakeDomHarness, state: Awaited<ReturnType<typeof loadRenderHelpersWithFakeDom>>["state"]) {
    harness.diagramElements.length = 0;
    state.selectedEditorNodeId = null;
    state.selectedSubgraphId = null;
    state.multiSelectedNodeIds = [];
    state.pendingRemoval = null;
}
