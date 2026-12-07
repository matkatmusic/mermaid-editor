import { test, mock } from "bun:test";
import assert from "node:assert/strict";
import { fakeElements, fakeMermaid, fakeState, installFakeGlobals } from "./renderTestFakes.ts";
import { getFakeModuleEntries } from "./renderTestModuleFakes.ts";

function installFakeModules(): void {
    for (const [modulePath, createModule] of getFakeModuleEntries())
        mock.module(modulePath, createModule);
}

// A bun module mock lasts for the whole test run and breaks later test files.  So the scenarios run in a child process: this file starts itself with RENDER_TEST_CHILD set.
function isRenderTestChild() {
    return process.env.RENDER_TEST_CHILD === "1";
}

async function assertRenderScenariosPassInOwnProcess() {
    // Scenario: the render() scenarios below pass when this file runs as a child process.  Steps: this file starts itself with RENDER_TEST_CHILD set and an empty config.  So no shared server starts.
    const child = Bun.spawn(["bun", "test", "--config=/dev/null", import.meta.path], { env: { ...process.env, RENDER_TEST_CHILD: "1" }, stdout: "pipe", stderr: "pipe" });
    const [standardOutput, errorOutput, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    // the child exits with code 0.
    assert.equal(exitCode, 0, standardOutput + errorOutput);
}

async function assertKeptDrawingIsNotDrawnAgain() {
    // Scenario: a second render() of the same text keeps the drawing but takes a new render id.  Steps: the page has a diagram text that no earlier render() used.
    const renderModule = await import("./render.ts");
    fakeElements.codeBox.value = "flowchart TD\n    A[kept]";
    // render() runs once and Mermaid draws the diagram.
    const drawCallsBefore = fakeMermaid.render.mock.calls.length;
    await renderModule.render();
    assert.equal(fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // render() runs again with the same text.
    const renderIdBeforeSecondRender = fakeState.renderId;
    await renderModule.render();
    // Mermaid does not draw again.
    assert.equal(fakeMermaid.render.mock.calls.length, drawCallsBefore + 1);
    // the render id still goes up by one, and the diagram box shows it.
    assert.equal(fakeState.renderId, renderIdBeforeSecondRender + 1);
    assert.equal(fakeElements.diagramBox.dataset.renderId, String(renderIdBeforeSecondRender));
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
