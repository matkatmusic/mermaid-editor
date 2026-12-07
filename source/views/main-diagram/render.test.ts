import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { executeNothing, RenderTestFakes, installFakeGlobals } from "./renderTestFakes.ts";
import { getFakeModuleEntries } from "./renderTestModuleFakes.ts";

function installFakeModules(): void {
    for (const [modulePath, createModule] of getFakeModuleEntries())
        mock.module(modulePath, createModule);
}

// A bun module mock breaks later test files, so the scenarios run in a child process.
function isRenderTestChild() {
    return process.env.RENDER_TEST_CHILD === "1";
}

function loadRenderModule() {
    return import("./render.ts");
}

async function assertRenderScenariosPassInOwnProcess() {
    // Scenario: the scenarios pass in a child process. An empty config starts no shared server.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, RENDER_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

async function assertMermaidStartsOnlyOnce() {
    // Scenario: the first render() sets up Mermaid and the pointerdown listener. A second render() does not.
    const renderModule = await loadRenderModule();
    RenderTestFakes.getInstance().fakeElements.codeBox.value = "flowchart TD\n    A[once]";
    // render() runs twice.
    await renderModule.render();
    await renderModule.render();
    // Mermaid is initialized one time.
    assert.equal(RenderTestFakes.getInstance().fakeMermaid.initialize.mock.calls.length, 1);
    // the output box gets one pointerdown listener.
    assert.equal(RenderTestFakes.getInstance().fakeElements.outputBox.addEventListener.mock.calls.length, 1);
    assert.equal(RenderTestFakes.getInstance().fakeElements.outputBox.addEventListener.mock.calls[0][0], "pointerdown");
}

async function assertSvgIsPlacedAndSized() {
    // Scenario: a new diagram text gets its SVG in the diagram box, sized by view box and scale.
    const renderModule = await loadRenderModule();
    RenderTestFakes.getInstance().fakeElements.codeBox.value = "flowchart TD\n    A[sized]";
    RenderTestFakes.getInstance().fakeState.diagramScale = null;
    // render() runs.
    await renderModule.render();
    // the scale is 1, and the SVG is in the diagram box.
    assert.equal(RenderTestFakes.getInstance().fakeState.diagramScale, 1);
    assert.match(RenderTestFakes.getInstance().fakeElements.diagramBox.innerHTML, /^<svg id="diagram-\d+"><\/svg>$/);
    // the SVG is 10 by 20 pixels: view box 10 by 20, scale 1, zoom 100 percent.
    assert.equal(RenderTestFakes.getInstance().fakeSvgElement.style.width, "10px");
    assert.equal(RenderTestFakes.getInstance().fakeSvgElement.style.height, "20px");
}

async function assertInvalidGraphIsReported() {
    // Scenario: an invalid diagram shows its error and a decision counter of 0 / 0.
    const renderModule = await loadRenderModule();
    const graphError = new Error("bad diagram");
    RenderTestFakes.getInstance().fakeGraphBehavior.error = graphError;
    // render() runs.
    await renderModule.render();
    RenderTestFakes.getInstance().fakeGraphBehavior.error = null;
    // the error goes to the error reporter, and the decision counter is 0 / 0.
    assert.deepEqual(RenderTestFakes.getInstance().reportedErrors, [graphError]);
    assert.equal(RenderTestFakes.getInstance().fakeElements.decisionCounter.textContent, "0 / 0");
    assert.equal(RenderTestFakes.getInstance().fakeState.currentDecisionId, null);
}

function createWaitingDraw() {
    let resolveDraw: (result: { svg: string }) => void = executeNothing;
    function createDrawPromise() {
        return new Promise<{ svg: string }>(storeResolver);
    }
    function storeResolver(resolve: (result: { svg: string }) => void) {
        resolveDraw = resolve;
    }
    function sendDrawResult(result: { svg: string }) {
        resolveDraw(result);
    }
    return { createDrawPromise, sendDrawResult };
}

async function assertStaleRenderWritesNothing() {
    // Scenario: an old render() that finishes after a newer render() writes nothing.
    const renderModule = await loadRenderModule();
    RenderTestFakes.getInstance().fakeElements.codeBox.value = "flowchart TD\n    A[stale first]";
    const waitingDraw = createWaitingDraw();
    RenderTestFakes.getInstance().fakeMermaid.render.mockImplementationOnce(waitingDraw.createDrawPromise);
    const firstRender = renderModule.render();
    // a second render() with another text runs to the end.
    RenderTestFakes.getInstance().fakeElements.codeBox.value = "flowchart TD\n    A[stale second]";
    await renderModule.render();
    const diagramHtmlAfterSecondRender = RenderTestFakes.getInstance().fakeElements.diagramBox.innerHTML;
    const renderIdAfterSecondRender = RenderTestFakes.getInstance().fakeElements.diagramBox.dataset.renderId;
    // the first draw finishes late.
    waitingDraw.sendDrawResult({ svg: "<svg id=\"late\"></svg>" });
    await firstRender;
    // the late draw changes nothing on the page.
    assert.equal(RenderTestFakes.getInstance().fakeElements.diagramBox.innerHTML, diagramHtmlAfterSecondRender);
    assert.equal(RenderTestFakes.getInstance().fakeElements.diagramBox.dataset.renderId, renderIdAfterSecondRender);
}

function main(): void {
    const runsAsRenderTestChild = isRenderTestChild();
    if (runsAsRenderTestChild) {
        installFakeGlobals();
        installFakeModules();
        test("test_render_starts_mermaid_and_the_pointerdown_hold_only_once", assertMermaidStartsOnlyOnce);
        test("test_render_puts_the_svg_in_the_diagram_box_and_sizes_it", assertSvgIsPlacedAndSized);
        test("test_render_reports_the_error_and_zeroes_the_decision_counter_when_the_graph_is_invalid", assertInvalidGraphIsReported);
        test("test_render_drops_the_result_of_a_render_that_a_newer_render_passed", assertStaleRenderWritesNothing);
    }
    else {
        test("test_render_scenarios_pass_in_their_own_process", assertRenderScenariosPassInOwnProcess);
    }
}

if (import.meta.main) {
    main();
}
