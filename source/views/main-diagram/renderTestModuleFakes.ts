import { createModuleFactory, executeNothing, RenderTestFakes, getEmptyArray, getFalse } from "./renderTestFakes.ts";

function getFirstArgument(text: string) {
    return text;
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

export function getFakeEditorGraph() {
    const graphError = RenderTestFakes.getInstance().fakeGraphBehavior.error;
    if (graphError !== null)
        throw graphError;
    return { nodes: new Map([["A", {}]]) };
}

function appendReportedError(error: unknown) {
    RenderTestFakes.getInstance().reportedErrors.push(error);
}

function getCodeBoxValue() {
    return RenderTestFakes.getInstance().fakeElements.codeBox.value;
}

type FakeModuleEntry = [string, () => object];

function getAppAndActionModuleEntries(): FakeModuleEntry[] {
    const fakeState = RenderTestFakes.getInstance().fakeState;
    const fakePhonePath: string[] = [];
    function getState() {
        return fakeState;
    }
    function getPhonePath() {
        return fakePhonePath;
    }
    return [
        ["../../app/dom.ts", createModuleFactory(RenderTestFakes.getInstance().fakeElements)],
        ["../../actions/navigation/decisionNav.ts", createModuleFactory({ updateDecisionCounter: executeNothing })],
        ["../../actions/navigation/phonePathSelection.ts", createModuleFactory({ clearInvalidPhonePreview: executeNothing })],
        // ["../../app/state.ts", createModuleFactory({ state: RenderTestFakes.getInstance().fakeState, phonePath: [] })],
        ["../../app/state.ts", createModuleFactory({ getState, getPhonePath })],
        ["../../actions/navigation/filteredRouteViewSource.ts", createModuleFactory({ buildMainViewSource: getCodeBoxValue })],
    ];
}

function getGraphModelModuleEntries(): FakeModuleEntry[] {
    return [
        ["../../model/editorGraph.ts", createModuleFactory({ getEditorGraph: getFakeEditorGraph })],
        ["../../model/diagramSource.ts", createModuleFactory({ parseEdges: getEmptyArray })],
        ["../../model/graphSlice.ts", createModuleFactory({ getSliceIds: getEmptyArray })],
        ["../../model/editorMetadata.ts", createModuleFactory({ splitEditorMetadata: getSourceOfText })],
        ["../../model/svgViewBox.ts", createModuleFactory({ getViewBoxSize: getFakeViewBox })],
        ["../../model/classLines.ts", createModuleFactory({ moveClassLinesToEnd: getFirstArgument })],
    ];
}

function getSourceBuilderModelModuleEntries(): FakeModuleEntry[] {
    return [
        ["../../model/labelCode.ts", createModuleFactory({ buildSourceWithCodeTags: getFirstArgument, buildSourceWithSpareSemicolons: getFirstArgument })],
        ["../../model/nodeSize.ts", createModuleFactory({ buildSourceWithSizeWrappers: getFirstArgument })],
        ["../../model/nodeLevel.ts", createModuleFactory({ buildSourceWithLevelBadges: getFirstArgument })],
        ["../../model/classDefStyles.ts", createModuleFactory({ buildSourceWithoutClassLevelKeys: getFirstArgument })],
        ["../../model/functionRouting.ts", createModuleFactory({ filterToFunctions: getFirstArgument })],
    ];
}

function getRenderViewModuleEntries(): FakeModuleEntry[] {
    return [
        ["./nodeTypeColors.ts", createModuleFactory({ applyNodeTypeColors: executeNothing })],
        ["./noteDots.ts", createModuleFactory({ applyNoteDots: executeNothing })],
        ["./renderHelpers.ts", createModuleFactory({ renderEditorSelection: executeNothing, applyPathHighlight: executeNothing, removeImportantFromInlineStrokes: executeNothing, reportEditorValidationError: appendReportedError })],
        ["../phone/phoneHtml.ts", createModuleFactory({ renderPhone: executeNothing })],
        ["../inspector/nodeInspectorFocus.ts", createModuleFactory({ updateNodeInspectorPosition: executeNothing })],
        ["../editor-drawer/sourceLines.ts", createModuleFactory({ renderSourceLines: executeNothing })],
    ];
}

function getMainDiagramViewModuleEntries(): FakeModuleEntry[] {
    return [
        ["./mermaidOptions.ts", createModuleFactory({ getMermaidOptions: getEmptyArray, isDarkTheme: getFalse })],
        ["./phonePathBottomQuestion.ts", createModuleFactory({ clearStalePhonePath: executeNothing, findBottomQuestionId: getQuestionId })],
        ["./nodeLevelMarks.ts", createModuleFactory({ applyNodeLevelMarks: executeNothing })],
        ["./offscreenArrowHeads.ts", createModuleFactory({ updateOffscreenArrowHeads: executeNothing })],
        ["./minimap.ts", createModuleFactory({ renderMinimap: executeNothing })],
        ["./outputPointerHold.ts", createModuleFactory({ getOutputPointerHeld: getNull, setOutputPointerHoldUntilPointerIsUp: executeNothing })],
    ];
}

export function getFakeModuleEntries(): FakeModuleEntry[] {
    return [
        ...getAppAndActionModuleEntries(),
        ...getGraphModelModuleEntries(),
        ...getSourceBuilderModelModuleEntries(),
        ...getRenderViewModuleEntries(),
        ...getMainDiagramViewModuleEntries(),
    ];
}
