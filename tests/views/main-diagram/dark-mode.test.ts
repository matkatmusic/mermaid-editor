import { test } from "node:test";
import assert from "node:assert/strict";
// import { registerBrowserHooks } from "../../browser-harness.ts";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
// import { executeAndWaitForRender, executeExpression, waitForExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression, send, waitForExpression, waitForFunction, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const CLICK_THEME_BUTTON = "document.getElementById('lightDarkModeBtn').click()";
const THEME_BUTTON_TEXT = "document.getElementById('lightDarkModeBtn').textContent";
const BODY_BACKGROUND = "getComputedStyle(document.body).backgroundColor";

async function reloadPage() {
  await send('Page.navigate', { url: `http://localhost:${SERVER_PORT}` });
  await waitForFunction('loadDiagram');
  await waitForExpression('state.watcher !== null');
}

test('test_theme_button_shows_dark_on_load_with_dark_background', async () => {
  assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').tagName"), 'BUTTON');
  assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').title"), 'Dark/Light');
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'dark');
  assert.equal(await executeExpression(BODY_BACKGROUND), 'rgb(30, 30, 30)');
});

test('test_dark_mode_on_renders_flowchart_node_text_black', async () => {
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'dark');
  assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram .node .nodeLabel p')).color"), 'rgb(0, 0, 0)');
});

test('test_theme_button_click_changes_to_light_and_the_next_click_to_dark', async () => {
  await executeExpression(CLICK_THEME_BUTTON);
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'light');
  assert.equal(await executeExpression(BODY_BACKGROUND), 'rgb(255, 255, 255)');
  await executeExpression(CLICK_THEME_BUTTON);
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'dark');
  assert.equal(await executeExpression(BODY_BACKGROUND), 'rgb(30, 30, 30)');
});

test('test_light_theme_choice_stays_after_a_reload', async () => {
  await executeExpression(CLICK_THEME_BUTTON);
  await reloadPage();
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'light');
  assert.equal(await executeExpression(BODY_BACKGROUND), 'rgb(255, 255, 255)');
  // All test files share this browser, so the stored choice must not stay.
  await executeExpression("localStorage.removeItem('theme')");
  await reloadPage();
  assert.equal(await executeExpression(THEME_BUTTON_TEXT), 'dark');
});

test('test_masked_decision_color_follows_dark_mode', async () => {
  await executeExpression("loadDiagram('accountability.mmd')");
  // await waitMilliseconds(500);
  await executeExpression("document.getElementById('resetBtn').click()");
  await waitForRender();
  await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_THEM_DONE_SPEAKING_Y"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
  // await waitMilliseconds(400);
  await waitForExpression("document.querySelector('#phoneDiagram .phone-decision-past') !== null");
  const maskColor = () => executeExpression(
    "getComputedStyle(document.querySelector('#phoneDiagram .phone-decision-past'), '::after').backgroundColor"
  );
  const setDark = (on: boolean) => executeExpression(`(() => { if (document.body.classList.contains('dark') !== ${on}) ${CLICK_THEME_BUTTON}; })()`);
  await setDark(true);
  // await waitMilliseconds(400);
  assert.equal(await maskColor(), 'rgba(255, 255, 255, 0.55)');
  await setDark(false);
  // await waitMilliseconds(400);
  assert.equal(await maskColor(), 'rgba(0, 0, 0, 0.55)');
  await executeExpression("document.getElementById('resetBtn').click()");
  await waitForRender();
  // await setDark(true);
  // await waitMilliseconds(400);
  await executeAndWaitForRender(() => setDark(true));
});
