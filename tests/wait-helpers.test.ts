import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression, waitForEditorAction, waitForRender, waitForTwoFrames } from "./cdp-evaluate.ts";
import { executeAndWaitForRender, executeAndWaitForScrollEnd, waitForExpression } from "./cdp-waits.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "./editor-helpers.ts";

// const TALL_SOURCE = ["flowchart TD", ...Array.from({ length: 40 }, (_unused, index) => `  N${index} --> N${index + 1}`)].join("\n");
function getTallSource() {
    const lines = ["flowchart TD"];
    for (let index = 0; index <= 40; index++) {
        lines.push(`  B_N${index}[Step ${index}]`);
    }
    for (let index = 0; index < 40; index++) {
        lines.push(`  B_N${index} --> B_N${index + 1}`);
    }
    return lines.join("\n");
}

async function loadTallDiagram() {
    await resetEditorFixture();
    await setEditorSource(getTallSource());
    await executeExpression("document.querySelector('#output').scrollTop = 0");
    await waitForTwoFrames();
}

async function assertWaitForExpressionReturnsWhenThePageValueBecomesTrue() {
    // The page value is false now. A page timer sets it true after 100 ms.
    await executeExpression("window.ready = false; setTimeout(() => { window.ready = true; }, 100); true");
    await waitForExpression("window.ready");
    assert.equal(await executeExpression("window.ready"), true);
}

async function assertWaitForExpressionThrowsWithTheExpressionAfterTheTimeout() {
    await assert.rejects(waitForExpression("false", 100), /false did not become true within 100ms/);
}

function launchNewRenderFromEditorSource() {
    // The action edits the source and starts a drawing without waiting for it.
    // return executeExpression("codeBox.value = 'flowchart TD\\n  A[One] --> B[Two]'; render(); true");
    return executeExpression("codeBox.value = 'flowchart TD\\n  B_ONE[One]\\n  B_TWO[Two]\\n  B_ONE --> B_TWO'; render(); true");
}

async function assertExecuteAndWaitForRenderReturnsAfterTheNewDrawingIsOnScreen() {
    await resetEditorFixture();
    await waitForRender();
    const svgIdBefore = await executeExpression<string>("document.querySelector('#diagram svg').id");
    await executeAndWaitForRender(launchNewRenderFromEditorSource);
    const svgIdAfter = await executeExpression<string>("document.querySelector('#diagram svg').id");
    assert.notEqual(svgIdAfter, svgIdBefore);
}

async function executeNoAction() {}

async function assertExecuteAndWaitForRenderThrowsWhenTheActionStartsNoRender() {
    await waitForRender();
    await assert.rejects(executeAndWaitForRender(executeNoAction, 100), /did not become true within 100ms/);
}

function launchSmoothScrollToFourHundred() {
    return executeExpression("document.querySelector('#output').scrollTo({ top: 400, behavior: 'smooth' }); true");
}

async function assertExecuteAndWaitForScrollEndReturnsAfterASmoothScrollStops() {
    await loadTallDiagram();
    await executeAndWaitForScrollEnd("#output", launchSmoothScrollToFourHundred);
    assert.equal(await executeExpression("document.querySelector('#output').scrollTop"), 400);
}

async function assertExecuteAndWaitForScrollEndIgnoresTheEndOfAScrollThatStartedBeforeIt() {
    await loadTallDiagram();
    // An instant scroll just after a frame: its scrollend comes with the next frame, after the helper starts.
    await executeExpression("new Promise((resolve) => requestAnimationFrame(() => setTimeout(() => { document.querySelector('#output').scrollTo({ top: 300, behavior: 'instant' }); resolve(true); })))");
    await executeAndWaitForScrollEnd("#output", launchSmoothScrollToFourHundred);
    assert.equal(await executeExpression("document.querySelector('#output').scrollTop"), 400);
}

async function assertExecuteAndWaitForScrollEndThrowsWhenNothingScrolls() {
    await assert.rejects(executeAndWaitForScrollEnd("#output", executeNoAction, 100), /did not become true within 100ms/);
}

async function assertWaitForEditorActionReturnsAfterThePromiseSettles() {
    await executeExpression("window.done = false; window.editorActionPromise = new Promise((resolve) => setTimeout(() => { window.done = true; resolve(); }, 100)); true");
    await waitForEditorAction();
    assert.equal(await executeExpression("window.done"), true);
}

async function assertWaitForEditorActionThrowsWhenThePromiseRejects() {
    await executeExpression("window.editorActionPromise = Promise.reject(new Error('boom')); window.editorActionPromise.catch(() => {}); true");
    await assert.rejects(waitForEditorAction(), /editor action failed: Error: boom/);
}

async function assertWaitForTwoFramesLetsAScrollListenerRun() {
    await loadTallDiagram();
    await executeExpression("window.sawScroll = false; document.querySelector('#output').addEventListener('scroll', () => { window.sawScroll = true; }, { once: true }); document.querySelector('#output').scrollTop = 100; true");
    await waitForTwoFrames();
    assert.equal(await executeExpression("window.sawScroll"), true);
}

function registerWaitHelpersTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_waitForExpression_returns_when_the_page_value_becomes_true", assertWaitForExpressionReturnsWhenThePageValueBecomesTrue);
    test("test_waitForExpression_throws_with_the_expression_after_the_timeout", assertWaitForExpressionThrowsWithTheExpressionAfterTheTimeout);
    test("test_executeAndWaitForRender_returns_after_the_new_drawing_is_on_screen", assertExecuteAndWaitForRenderReturnsAfterTheNewDrawingIsOnScreen);
    test("test_executeAndWaitForRender_throws_when_the_action_starts_no_render", assertExecuteAndWaitForRenderThrowsWhenTheActionStartsNoRender);
    test("test_executeAndWaitForScrollEnd_returns_after_a_smooth_scroll_stops", assertExecuteAndWaitForScrollEndReturnsAfterASmoothScrollStops);
    test("test_executeAndWaitForScrollEnd_ignores_the_end_of_a_scroll_that_started_before_it", assertExecuteAndWaitForScrollEndIgnoresTheEndOfAScrollThatStartedBeforeIt);
    test("test_executeAndWaitForScrollEnd_throws_when_nothing_scrolls", assertExecuteAndWaitForScrollEndThrowsWhenNothingScrolls);
    test("test_waitForEditorAction_returns_after_the_promise_settles", assertWaitForEditorActionReturnsAfterThePromiseSettles);
    test("test_waitForEditorAction_throws_when_the_promise_rejects", assertWaitForEditorActionThrowsWhenThePromiseRejects);
    test("test_waitForTwoFrames_lets_a_scroll_listener_run", assertWaitForTwoFramesLetsAScrollListenerRun);
}

describe("wait helpers", registerWaitHelpersTests);
