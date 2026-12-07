import { mock } from "bun:test";

export function doNothing() {}

function getEmptyArray() {
    return [];
}

function getFirstArgument(text: string) {
    return text;
}

function getFalse() {
    return false;
}

function getQuestionId() {
    return "Q";
}

function getNull() {
    return null;
}

function getSourceOfText(text: string) {
    return { source: text };
}

function getFakeViewBox() {
    return { width: 10, height: 20 };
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
        classList: { remove: doNothing },
        addEventListener: mock(doNothing as (eventName: string) => void),
        querySelector: getFakeSvgElement,
        querySelectorAll: getEmptyArray,
        getBoundingClientRect: getFakeRect,
        remove: doNothing,
        appendChild: doNothing,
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
function getFakeEditorGraph() {
    if (fakeGraphBehavior.error !== null)
        throw fakeGraphBehavior.error;
    return { nodes: new Map([["A", {}]]) };
}

export const reportedErrors: unknown[] = [];
function appendReportedError(error: unknown) {
    reportedErrors.push(error);
}

async function renderFakeSvg(id: string) {
    return { svg: `<svg id="${id}"></svg>` };
}

export const fakeMermaid = {
    initialize: mock(doNothing),
    render: mock(renderFakeSvg),
};

export function createModuleFactory(moduleExports: object) {
    function createModule() {
        return moduleExports;
    }
    return createModule;
}

function getCodeBoxValue() {
    return fakeElements.codeBox.value;
}

export function installFakeGlobals() {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.mermaid = fakeMermaid;
    globalScope.document = { body: { classList: { contains: getFalse } } };
}

function installFakeAppAndActionModules() {
    mock.module("../../app/dom.ts", createModuleFactory(fakeElements));
    mock.module("../../actions/navigation/decision-nav.ts", createModuleFactory({ updateDecisionCounter: doNothing }));
    mock.module("../../actions/navigation/phonePathSelection.ts", createModuleFactory({ clearInvalidPhonePreview: doNothing }));
    mock.module("../../app/state.ts", createModuleFactory({ state: fakeState, phonePath: [] }));
    mock.module("../../actions/navigation/filteredRouteViewSource.ts", createModuleFactory({ buildMainViewSource: getCodeBoxValue }));
}

function installFakeModelModules() {
    mock.module("../../model/editorGraph.ts", createModuleFactory({ getEditorGraph: getFakeEditorGraph }));
    mock.module("../../model/diagram-source.ts", createModuleFactory({ parseEdges: getEmptyArray }));
    mock.module("../../model/graphSlice.ts", createModuleFactory({ getSliceIds: getEmptyArray }));
    mock.module("../../model/editor-metadata.ts", createModuleFactory({ splitEditorMetadata: getSourceOfText }));
    mock.module("../../model/svgViewBox.ts", createModuleFactory({ getViewBoxSize: getFakeViewBox }));
    mock.module("../../model/class-lines.ts", createModuleFactory({ moveClassLinesToEnd: getFirstArgument }));
    mock.module("../../model/labelCode.ts", createModuleFactory({ buildSourceWithCodeTags: getFirstArgument, buildSourceWithSpareSemicolons: getFirstArgument }));
    mock.module("../../model/node-size.ts", createModuleFactory({ buildSourceWithSizeWrappers: getFirstArgument }));
    mock.module("../../model/nodeLevel.ts", createModuleFactory({ buildSourceWithLevelBadges: getFirstArgument }));
    mock.module("../../model/classDefStyles.ts", createModuleFactory({ buildSourceWithoutClassLevelKeys: getFirstArgument }));
    mock.module("../../model/functionRouting.ts", createModuleFactory({ filterToFunctions: getFirstArgument }));
}

function installFakeViewModules() {
    mock.module("./nodeTypeColors.ts", createModuleFactory({ applyNodeTypeColors: doNothing }));
    mock.module("./noteDots.ts", createModuleFactory({ applyNoteDots: doNothing }));
    mock.module("./renderHelpers.ts", createModuleFactory({ renderEditorSelection: doNothing, applyPathHighlight: doNothing, removeImportantFromInlineStrokes: doNothing, reportEditorValidationError: appendReportedError }));
    mock.module("../phone/phoneHtml.ts", createModuleFactory({ renderPhone: doNothing }));
    mock.module("../inspector/nodeInspectorFocus.ts", createModuleFactory({ updateNodeInspectorPosition: doNothing }));
    mock.module("../editor-drawer/sourceLines.ts", createModuleFactory({ renderSourceLines: doNothing }));
    mock.module("./mermaidOptions.ts", createModuleFactory({ getMermaidOptions: getEmptyArray, isDarkTheme: getFalse }));
    mock.module("./phonePathBottomQuestion.ts", createModuleFactory({ clearStalePhonePath: doNothing, findBottomQuestionId: getQuestionId }));
    mock.module("./nodeLevelMarks.ts", createModuleFactory({ applyNodeLevelMarks: doNothing }));
    mock.module("./offscreenArrowHeads.ts", createModuleFactory({ updateOffscreenArrowHeads: doNothing }));
    mock.module("./minimap.ts", createModuleFactory({ renderMinimap: doNothing }));
    mock.module("./outputPointerHold.ts", createModuleFactory({ getOutputPointerHeld: getNull, setOutputPointerHoldUntilPointerIsUp: doNothing }));
}

export function installFakeModules() {
    installFakeAppAndActionModules();
    installFakeModelModules();
    installFakeViewModules();
}
