import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { RenderTestFakes, installFakeGlobals } from "./renderTestFakes.ts";
import { getFakeModuleEntries } from "./renderTestModuleFakes.ts";

function installFakeModules(): void {
    for (const [modulePath, createModule] of getFakeModuleEntries())
        mock.module(modulePath, createModule);
}

// A bun module mock breaks later test files, so the scenarios run in a child process.
function isRenderTestChild() {
    return process.env.RENDER_TEST_CHILD === "1";
}

async function assertRenderScenariosPassInOwnProcess() {
    // Scenario: the scenarios pass in a child process. An empty config starts no shared server.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, RENDER_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

async function assertKeptDrawingIsNotDrawnAgain() {
    // Scenario: a second render() of the same text keeps the drawing but takes a new render id.
    const renderModule = await import("./render.ts");
    RenderTestFakes.getInstance().fakeElements.codeBox.value = "flowchart TD\n    A[kept]";
    // render() runs once and Mermaid draws the diagram.
    const drawCallsBefore = RenderTestFakes.getInstance().fakeMermaid.render.mock.calls.length;
    await renderModule.render();
    assert.equal(RenderTestFakes.getInstance().fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // render() runs again with the same text.
    const renderIdBeforeSecondRender = RenderTestFakes.getInstance().fakeState.renderId;
    await renderModule.render();
    // Mermaid does not draw again.
    assert.equal(RenderTestFakes.getInstance().fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // the render id still goes up by one, and the diagram box shows it.
    assert.equal(RenderTestFakes.getInstance().fakeState.renderId, renderIdBeforeSecondRender + 1);
    assert.equal(RenderTestFakes.getInstance().fakeElements.diagramBox.dataset.renderId, String(renderIdBeforeSecondRender));
}

function main(): void {
    const runsAsRenderTestChild = isRenderTestChild();
    if (runsAsRenderTestChild) {
        installFakeGlobals();
        installFakeModules();
        test("test_render_does_not_draw_again_when_the_source_key_is_unchanged", assertKeptDrawingIsNotDrawnAgain);
    }
    else {
        test("test_render_scenarios_pass_in_their_own_process", assertRenderScenariosPassInOwnProcess);
    }
}

if (import.meta.main) {
    main();
}
