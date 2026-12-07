import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { executeNothing, fakeElements, fakeGraphBehavior, fakeMermaid, fakeState, fakeSvgElement, installFakeGlobals, reportedErrors } from "./renderTestFakes.ts";
import { getFakeModuleEntries } from "./renderTestModuleFakes.ts";

function installFakeModules(): void {
    for (const [modulePath, createModule] of getFakeModuleEntries())
        mock.module(modulePath, createModule);
}

// A bun module mock lasts for the whole test run and breaks the test files after it.  So the scenarios run in a child process: this file starts itself with RENDER_TEST_CHILD set.
function isRenderTestChild() {
    return process.env.RENDER_TEST_CHILD === "1";
}

function loadRenderModule() {
    return import("./render.ts");
}

async function assertRenderScenariosPassInOwnProcess() {
    // Scenario: the render() scenarios below pass when this file runs as a child process.  Steps: this file starts itself with RENDER_TEST_CHILD set and an empty config.  So no shared server starts.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, RENDER_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

async function assertMermaidStartsOnlyOnce() {
    // Scenario: the first render() sets up Mermaid and the pointerdown listener.  A second render() does not repeat it.  Steps: the page has a diagram text.
    const renderModule = await loadRenderModule();
    fakeElements.codeBox.value = "flowchart TD\n    A[once]";
    // render() runs twice.
    await renderModule.render();
    await renderModule.render();
    // Mermaid is initialized one time.
    assert.equal(fakeMermaid.initialize.mock.calls.length, 1);
    // the output box gets one pointerdown listener.
    assert.equal(fakeElements.outputBox.addEventListener.mock.calls.length, 1);
    assert.equal(fakeElements.outputBox.addEventListener.mock.calls[0][0], "pointerdown");
}

async function assertSvgIsPlacedAndSized() {
    // Scenario: a new text gets its SVG in the diagram box.  The width and height come from the view box and the scale.  Steps: the page has a new diagram text, and the scale is not set.
    const renderModule = await loadRenderModule();
    fakeElements.codeBox.value = "flowchart TD\n    A[sized]";
    fakeState.diagramScale = null;
    // render() runs.
    await renderModule.render();
    // the scale is 1, and the SVG is in the diagram box.
    assert.equal(fakeState.diagramScale, 1);
    assert.match(fakeElements.diagramBox.innerHTML, /^<svg id="diagram-\d+"><\/svg>$/);
    // the SVG is 10 by 20 pixels: view box 10 by 20, scale 1, zoom 100 percent.
    assert.equal(fakeSvgElement.style.width, "10px");
    assert.equal(fakeSvgElement.style.height, "20px");
}

async function assertInvalidGraphIsReported() {
    // Scenario: an invalid diagram shows its editor error and a decision counter of 0 / 0.  Steps: the editor graph throws an error.
    const renderModule = await loadRenderModule();
    const graphError = new Error("bad diagram");
    fakeGraphBehavior.error = graphError;
    // render() runs.
    await renderModule.render();
    fakeGraphBehavior.error = null;
    // the error goes to the error reporter, and the decision counter is 0 / 0.
    assert.deepEqual(reportedErrors, [graphError]);
    assert.equal(fakeElements.decisionCounter.textContent, "0 / 0");
    assert.equal(fakeState.currentDecisionId, null);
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
    // Scenario: a render() that waits for Mermaid while a newer render() starts writes nothing.  Steps: the first render() waits on a Mermaid draw that has not finished.
    const renderModule = await loadRenderModule();
    fakeElements.codeBox.value = "flowchart TD\n    A[stale first]";
    const waitingDraw = createWaitingDraw();
    fakeMermaid.render.mockImplementationOnce(waitingDraw.createDrawPromise);
    const firstRender = renderModule.render();
    // a second render() with another text runs to the end.
    fakeElements.codeBox.value = "flowchart TD\n    A[stale second]";
    await renderModule.render();
    const diagramHtmlAfterSecondRender = fakeElements.diagramBox.innerHTML;
    const renderIdAfterSecondRender = fakeElements.diagramBox.dataset.renderId;
    // the first draw finishes late.
    waitingDraw.sendDrawResult({ svg: "<svg id=\"late\"></svg>" });
    await firstRender;
    // the late draw changes nothing on the page.
    assert.equal(fakeElements.diagramBox.innerHTML, diagramHtmlAfterSecondRender);
    assert.equal(fakeElements.diagramBox.dataset.renderId, renderIdAfterSecondRender);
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
