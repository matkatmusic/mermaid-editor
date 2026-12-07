import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression, waitForEditorAction, waitForRender, waitForTwoFrames } from "./cdpEvaluate.ts";
import { openEditorDrawer, resetEditorFixture } from "./editor-helpers.ts";

async function assertWaitForRenderReturnsAfterNewDrawingIsOnScreen() {
    // Step: the source changes, then the call waits for the drawing, so the drawing has a new id.
    await resetEditorFixture();
    const svgIdBefore = await executeExpression<string>("document.querySelector('#diagram svg').id");
    await executeExpression("codeBox.value = 'flowchart TD\\n  B_ONE[One]\\n  B_TWO[Two]\\n  B_ONE --> B_TWO'; true");
    await waitForRender();
    const svgIdAfter = await executeExpression<string>("document.querySelector('#diagram svg').id");
    assert.notEqual(svgIdAfter, svgIdBefore);
}

async function assertWaitForEditorActionReturnsAfterEditorActionSettles() {
    // Step: the editor action finishes after 100 ms, then the call waits for it.
    await executeExpression("window.actionDone = false; window.editorActionPromise = new Promise((resolve) => setTimeout(() => { window.actionDone = true; resolve(); }, 100)); true");
    await waitForEditorAction();
    assert.equal(await executeExpression("window.actionDone"), true);
}

async function assertWaitForEditorActionFailsWhenEditorActionRejects() {
    // Step: the editor action rejects, so the call fails with the text of the page error.
    await executeExpression("window.editorActionPromise = Promise.reject(new Error('action fault')); window.editorActionPromise.catch(() => {}); true");
    await assert.rejects(waitForEditorAction(), /editor action failed: Error: action fault/);
}

async function assertWaitForTwoFramesReturnsAfterTwoAnimationFrames() {
    // Step: the page counts frames, then the call waits two frames and sees at least two.
    await executeExpression("window.frameCount = 0; const countFrame = () => { window.frameCount += 1; requestAnimationFrame(countFrame); }; requestAnimationFrame(countFrame); true");
    await waitForTwoFrames();
    assert.ok((await executeExpression<number>("window.frameCount")) >= 2);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_waitForRender_returns_after_the_new_drawing_is_on_screen", assertWaitForRenderReturnsAfterNewDrawingIsOnScreen);
    test("test_waitForEditorAction_returns_after_the_editor_action_settles", assertWaitForEditorActionReturnsAfterEditorActionSettles);
    test("test_waitForEditorAction_fails_when_the_editor_action_rejects", assertWaitForEditorActionFailsWhenEditorActionRejects);
    test("test_waitForTwoFrames_returns_after_two_animation_frames", assertWaitForTwoFramesReturnsAfterTwoAnimationFrames);
}

if (import.meta.main) {
    main();
}
