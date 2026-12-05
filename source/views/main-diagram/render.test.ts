import { test, mock } from "bun:test";
import assert from "node:assert/strict";

// A bun module mock lasts for the whole test run and breaks the test files after it.  So the scenarios run in a child process: this file starts itself with RENDER_TEST_CHILD set.
const isRenderTestChild = process.env.RENDER_TEST_CHILD === "1";

function doNothing() {}

function returnEmptyArray() {
    return [];
}

function returnFirstArgument(text: string) {
    return text;
}

function returnFalse() {
    return false;
}

function returnQuestionId() {
    return "Q";
}

function returnNull() {
    return null;
}

function returnSourceOfText(text: string) {
    return { source: text };
}

function returnFakeViewBox() {
    return { width: 10, height: 20 };
}

function returnFakeRect() {
    return { width: 800, height: 600, left: 0, top: 0, right: 800, bottom: 600 };
}

function createFakeElement() {
    return {
        value: "",
        hidden: false,
        textContent: "",
        innerHTML: "",
        scrollLeft: 0,
        scrollTop: 0,
        dataset: {} as Record<string, string>,
        style: {} as Record<string, string>,
        classList: { remove: doNothing },
        addEventListener: mock(doNothing as (eventName: string) => void),
        querySelector: returnFakeSvgElement,
        querySelectorAll: returnEmptyArray,
        getBoundingClientRect: returnFakeRect,
        remove: doNothing,
        appendChild: doNothing,
    };
}

const fakeSvgElement = createFakeElement();
function returnFakeSvgElement() {
    return fakeSvgElement;
}

const fakeElements = {
    codeBox: createFakeElement(),
    decisionCounter: createFakeElement(),
    diagramBox: createFakeElement(),
    errorBox: createFakeElement(),
    errorLog: createFakeElement(),
    openFileMessage: createFakeElement(),
    outputBox: createFakeElement(),
};

const fakeState = { renderId: 0, diagramScale: null as number | null, mainZoomPercent: 100, functionsOnly: false, currentBottomQ: null as string | null, phoneFocusNodeId: null, currentDecisionId: "stale" as string | null };

const fakeGraphBehavior = { error: null as Error | null };
function getFakeEditorGraph() {
    if (fakeGraphBehavior.error !== null)
        throw fakeGraphBehavior.error;
    return { nodes: new Map([["A", {}]]) };
}

const reportedErrors: unknown[] = [];
function recordReportedError(error: unknown) {
    reportedErrors.push(error);
}

async function renderFakeSvg(id: string) {
    return { svg: `<svg id="${id}"></svg>` };
}

const fakeMermaid = {
    initialize: mock(doNothing),
    render: mock(renderFakeSvg),
};

function createModuleFactory(moduleExports: object) {
    function createModule() {
        return moduleExports;
    }
    return createModule;
}

function returnCodeBoxValue() {
    return fakeElements.codeBox.value;
}

function installFakeGlobals() {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.mermaid = fakeMermaid;
    globalScope.document = { body: { classList: { contains: returnFalse } } };
}

function installFakeModules() {
    mock.module("../../app/dom.ts", createModuleFactory(fakeElements));
    mock.module("../../model/editor-graph.ts", createModuleFactory({ getEditorGraph: getFakeEditorGraph }));
    mock.module("../../actions/navigation/decision-nav.ts", createModuleFactory({ updateDecisionCounter: doNothing }));
    mock.module("../../actions/navigation/phone-path-selection.ts", createModuleFactory({ clearInvalidPhonePreview: doNothing }));
    mock.module("../../model/diagram-source.ts", createModuleFactory({ parseEdges: returnEmptyArray }));
    mock.module("../../model/graph-slice.ts", createModuleFactory({ getSliceIds: returnEmptyArray }));
    mock.module("../../app/state.ts", createModuleFactory({ state: fakeState, phonePath: [] }));
    mock.module("./node-type-colors.ts", createModuleFactory({ applyNodeTypeColors: doNothing }));
    mock.module("./note-dots.ts", createModuleFactory({ applyNoteDots: doNothing }));
    mock.module("./render-helpers.ts", createModuleFactory({ renderEditorSelection: doNothing, applyPathHighlight: doNothing, removeImportantFromInlineStrokes: doNothing, reportEditorValidationError: recordReportedError }));
    mock.module("../phone/phone-html.ts", createModuleFactory({ renderPhone: doNothing }));
    mock.module("../inspector/node-inspector-focus.ts", createModuleFactory({ updateNodeInspectorPosition: doNothing }));
    mock.module("../editor-drawer/source-lines.ts", createModuleFactory({ renderSourceLines: doNothing }));
    mock.module("./mermaid-options.ts", createModuleFactory({ getMermaidOptions: returnEmptyArray, isDarkTheme: returnFalse }));
    mock.module("./phone-path-bottom-question.ts", createModuleFactory({ clearStalePhonePath: doNothing, findBottomQuestionId: returnQuestionId }));
    mock.module("./node-level-marks.ts", createModuleFactory({ applyNodeLevelMarks: doNothing }));
    mock.module("./offscreen-arrow-heads.ts", createModuleFactory({ updateOffscreenArrowHeads: doNothing }));
    mock.module("./minimap.ts", createModuleFactory({ renderMinimap: doNothing }));
    mock.module("../../actions/navigation/filtered-route-view-source.ts", createModuleFactory({ buildMainViewSource: returnCodeBoxValue }));
    mock.module("../../model/editor-metadata.ts", createModuleFactory({ splitEditorMetadata: returnSourceOfText }));
    mock.module("../../model/svg-view-box.ts", createModuleFactory({ getViewBoxSize: returnFakeViewBox }));
    mock.module("../../model/class-lines.ts", createModuleFactory({ moveClassLinesToEnd: returnFirstArgument }));
    mock.module("../../model/label-code.ts", createModuleFactory({ buildSourceWithCodeTags: returnFirstArgument, buildSourceWithSpareSemicolons: returnFirstArgument }));
    mock.module("../../model/node-size.ts", createModuleFactory({ buildSourceWithSizeWrappers: returnFirstArgument }));
    mock.module("../../model/node-level.ts", createModuleFactory({ buildSourceWithLevelBadges: returnFirstArgument }));
    mock.module("../../model/class-def-styles.ts", createModuleFactory({ buildSourceWithoutClassLevelKeys: returnFirstArgument }));
    mock.module("../../model/function-routing.ts", createModuleFactory({ filterToFunctions: returnFirstArgument }));
    mock.module("./output-pointer-hold.ts", createModuleFactory({ getOutputPointerHeld: returnNull, setOutputPointerHoldUntilPointerIsUp: doNothing }));
}

if (isRenderTestChild) {
    installFakeGlobals();
    installFakeModules();
}
const renderModule = isRenderTestChild ? await import("./render.ts") : null;
const scenarioTest = isRenderTestChild ? test : test.skip;

async function assertRenderScenariosPassInOwnProcess() {
    // Scenario: the render() scenarios below pass when this file runs as a child process.  Steps: this file starts itself with RENDER_TEST_CHILD set and an empty config, so no shared server starts.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, RENDER_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

if (!isRenderTestChild)
    test("test_render_scenarios_pass_in_their_own_process", assertRenderScenariosPassInOwnProcess);

async function assertMermaidStartsOnlyOnce() {
    // Scenario: the first render() sets up Mermaid and the pointerdown listener, and a second render() does not repeat it.  Steps: the page has a diagram text.
    fakeElements.codeBox.value = "flowchart TD\n    A[once]";
    // render() runs twice.
    await renderModule!.render();
    await renderModule!.render();
    // Mermaid is initialized one time.
    assert.equal(fakeMermaid.initialize.mock.calls.length, 1);
    // the output box gets one pointerdown listener.
    assert.equal(fakeElements.outputBox.addEventListener.mock.calls.length, 1);
    assert.equal(fakeElements.outputBox.addEventListener.mock.calls[0][0], "pointerdown");
}

scenarioTest("test_render_starts_mermaid_and_the_pointerdown_hold_only_once", assertMermaidStartsOnlyOnce);

async function assertKeptDrawingIsNotDrawnAgain() {
    // Scenario: a second render() of the same text keeps the drawing but takes a new render id.  Steps: the page has a diagram text that no earlier render() used.
    fakeElements.codeBox.value = "flowchart TD\n    A[kept]";
    // render() runs once and Mermaid draws the diagram.
    const drawCallsBefore = fakeMermaid.render.mock.calls.length;
    await renderModule!.render();
    assert.equal(fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // render() runs again with the same text.
    const renderIdBeforeSecondRender = fakeState.renderId;
    await renderModule!.render();
    // Mermaid does not draw again.
    assert.equal(fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // the render id still goes up by one, and the diagram box shows it.
    assert.equal(fakeState.renderId, renderIdBeforeSecondRender + 1);
    assert.equal(fakeElements.diagramBox.dataset.renderId, String(renderIdBeforeSecondRender));
}

scenarioTest("test_render_does_not_draw_again_when_the_source_key_is_unchanged", assertKeptDrawingIsNotDrawnAgain);

async function assertSvgIsPlacedAndSized() {
    // Scenario: a new text gets its SVG in the diagram box with width and height from the view box and the scale.  Steps: the page has a new diagram text, and the scale is not set.
    fakeElements.codeBox.value = "flowchart TD\n    A[sized]";
    fakeState.diagramScale = null;
    // render() runs.
    await renderModule!.render();
    // the scale is 1, and the SVG is in the diagram box.
    assert.equal(fakeState.diagramScale, 1);
    assert.match(fakeElements.diagramBox.innerHTML, /^<svg id="diagram-\d+"><\/svg>$/);
    // the SVG is 10 by 20 pixels: view box 10 by 20, scale 1, zoom 100 percent.
    assert.equal(fakeSvgElement.style.width, "10px");
    assert.equal(fakeSvgElement.style.height, "20px");
}

scenarioTest("test_render_puts_the_svg_in_the_diagram_box_and_sizes_it", assertSvgIsPlacedAndSized);

async function assertInvalidGraphIsReported() {
    // Scenario: an invalid diagram shows its editor error and a decision counter of 0 / 0.  Steps: the editor graph throws an error.
    const graphError = new Error("bad diagram");
    fakeGraphBehavior.error = graphError;
    // render() runs.
    await renderModule!.render();
    fakeGraphBehavior.error = null;
    // the error goes to the error reporter, and the decision counter is 0 / 0.
    assert.deepEqual(reportedErrors, [graphError]);
    assert.equal(fakeElements.decisionCounter.textContent, "0 / 0");
    assert.equal(fakeState.currentDecisionId, null);
}

scenarioTest("test_render_reports_the_error_and_zeroes_the_decision_counter_when_the_graph_is_invalid", assertInvalidGraphIsReported);

function createWaitingDraw() {
    let resolveDraw: (result: { svg: string }) => void = doNothing;
    function startDraw() {
        return new Promise<{ svg: string }>(captureResolver);
    }
    function captureResolver(resolve: (result: { svg: string }) => void) {
        resolveDraw = resolve;
    }
    function finishDraw(result: { svg: string }) {
        resolveDraw(result);
    }
    return { startDraw, finishDraw };
}

async function assertStaleRenderWritesNothing() {
    // Scenario: a render() that waits for Mermaid while a newer render() starts writes nothing.  Steps: the first render() waits on a Mermaid draw that has not finished.
    fakeElements.codeBox.value = "flowchart TD\n    A[stale first]";
    const waitingDraw = createWaitingDraw();
    fakeMermaid.render.mockImplementationOnce(waitingDraw.startDraw);
    const firstRender = renderModule!.render();
    // a second render() with another text runs to the end.
    fakeElements.codeBox.value = "flowchart TD\n    A[stale second]";
    await renderModule!.render();
    const diagramHtmlAfterSecondRender = fakeElements.diagramBox.innerHTML;
    const renderIdAfterSecondRender = fakeElements.diagramBox.dataset.renderId;
    // the first draw finishes late.
    waitingDraw.finishDraw({ svg: "<svg id=\"late\"></svg>" });
    await firstRender;
    // the late draw changes nothing on the page.
    assert.equal(fakeElements.diagramBox.innerHTML, diagramHtmlAfterSecondRender);
    assert.equal(fakeElements.diagramBox.dataset.renderId, renderIdAfterSecondRender);
}

scenarioTest("test_render_drops_the_result_of_a_render_that_a_newer_render_passed", assertStaleRenderWritesNothing);
