import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression, send, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";

interface MousePoint { x: number; y: number }
interface NodeTextSelection { activeId: string; value: string; start: number | null; end: number | null }

async function setSlowMermaidRender() {
    await executeExpression(`(() => {
    window.__originalMermaidRender = mermaid.render;
    mermaid.render = async (...args) => {
      const result = await window.__originalMermaidRender.apply(mermaid, args);
      await new Promise((resolve) => setTimeout(resolve, 150));
      return result;
    };
  })()`);
}

async function findMiddleNodeCenter(): Promise<MousePoint> {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: MousePoint = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const node = document.querySelector('#diagram [id*="flowchart-B_MIDDLE-"]');
    node.scrollIntoView({ block: 'center', inline: 'center' });
    const rect = node.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })())`));
    return center;
}

async function sendMousePress(center: MousePoint, clickCount: number) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount });
}

async function sendMouseRelease(center: MousePoint, clickCount: number) {
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount });
}

async function readNodeTextSelection(): Promise<NodeTextSelection> {
    // const selection = JSON.parse(await executeExpression(`JSON.stringify({
    const selection: NodeTextSelection = JSON.parse(await executeExpression(`JSON.stringify({
    activeId: document.activeElement.id,
    value: document.getElementById('nodeTextInput').value,
    start: document.getElementById('nodeTextInput').selectionStart,
    end: document.getElementById('nodeTextInput').selectionEnd,
  })`));
    return selection;
}

async function sendClickThenHeldSecondPress(center: MousePoint) {
    // Step: click once, press again 40 ms later, and hold 300 ms: the slow render ends in that hold.
    await sendMousePress(center, 1);
    await sendMouseRelease(center, 1);
    await waitMilliseconds(40);
    await sendMousePress(center, 2);
    await waitMilliseconds(300);
    // await releaseMouse(2);
    // await waitMilliseconds(600);
    async function sendSecondMouseRelease() {
        await sendMouseRelease(center, 2);
    }
    await executeAndWaitForRender(sendSecondMouseRelease);
}

function assertNodeTextFullySelected(selection: NodeTextSelection) {
    // Step: the Node Text input has focus and all of its text is selected.
    assert.equal(selection.activeId, "nodeTextInput");
    assert.equal(selection.value, "Middle");
    assert.equal(selection.start, 0);
    assert.equal(selection.end, selection.value.length);
}

async function executeDoubleClickDuringRenderTest() {
    // Scenario: the first click re-renders the diagram; a render that ends during the second press blocks dblclick.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    // await waitMilliseconds(500);
    // Step: make every Mermaid render 150 ms slower, so the first click's render ends about 200 ms later.
    await setSlowMermaidRender();
    const center = await findMiddleNodeCenter();
    await sendClickThenHeldSecondPress(center);
    const selection = await readNodeTextSelection();
    await executeExpression("mermaid.render = window.__originalMermaidRender");
    assertNodeTextFullySelected(selection);
}

function registerDoubleClickDuringRenderTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_double_click_works_when_the_render_of_the_first_click_ends_between_the_second_press_and_release", executeDoubleClickDuringRenderTest);
}

describe("dblclick during render", registerDoubleClickDuringRenderTests);
