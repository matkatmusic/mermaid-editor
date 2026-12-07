import { mock } from "bun:test";

export function executeNothing() {}

export function getEmptyArray() {
    return [];
}

export function getFalse() {
    return false;
}

function getFakeRect() {
    return { width: 800, height: 600, left: 0, top: 0, right: 800, bottom: 600 };
}

function createFakeElementFields() {
    return {
        value: "",
        hidden: false,
        textContent: "",
        innerHTML: "",
        scrollLeft: 0,
        scrollTop: 0,
        dataset: {} as Record<string, string>,
        style: {} as Record<string, string>,
    };
}

function createFakeElementMethods() {
    return {
        classList: { remove: executeNothing },
        addEventListener: mock(executeNothing as (eventName: string) => void),
        querySelector: getFakeSvgElement,
        querySelectorAll: getEmptyArray,
        getBoundingClientRect: getFakeRect,
        remove: executeNothing,
        appendChild: executeNothing,
    };
}

function createFakeElement() {
    return { ...createFakeElementFields(), ...createFakeElementMethods() };
}

export const fakeSvgElement = createFakeElement();
function getFakeSvgElement() {
    return fakeSvgElement;
}

export const fakeElements = {
    codeBox: createFakeElement(),
    decisionCounter: createFakeElement(),
    diagramBox: createFakeElement(),
    errorBox: createFakeElement(),
    errorLog: createFakeElement(),
    openFileMessage: createFakeElement(),
    outputBox: createFakeElement(),
};

export const fakeState = { renderId: 0, diagramScale: null as number | null, mainZoomPercent: 100, functionsOnly: false, currentBottomQ: null as string | null, phoneFocusNodeId: null, currentDecisionId: "stale" as string | null };

export const fakeGraphBehavior = { error: null as Error | null };

export const reportedErrors: unknown[] = [];

async function renderFakeSvg(id: string) {
    return { svg: `<svg id="${id}"></svg>` };
}

export const fakeMermaid = {
    initialize: mock(executeNothing),
    render: mock(renderFakeSvg),
};

export function createModuleFactory(moduleExports: object) {
    function createModule() {
        return moduleExports;
    }
    return createModule;
}

export function installFakeGlobals() {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.mermaid = fakeMermaid;
    globalScope.document = { body: { classList: { contains: getFalse } } };
}
