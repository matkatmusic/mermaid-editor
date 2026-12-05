import { test } from "node:test";
import assert from "node:assert/strict";
// import { registerBrowserHooks } from "../../browser-harness.ts";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
// import { executeAndWaitForRender, executeExpression, waitForExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression, send, waitForExpression, waitForFunction, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

function getClickThemeButtonExpression(): string {
    return "document.getElementById('lightDarkModeBtn').click()";
}

function getThemeButtonTextExpression(): string {
    return "document.getElementById('lightDarkModeBtn').textContent";
}

function getBodyBackgroundExpression(): string {
    return "getComputedStyle(document.body).backgroundColor";
}

async function refreshPage() {
    await send('Page.navigate', { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction('loadDiagram');
    await waitForExpression('state.watcher !== null');
}

async function test_assertThemeButtonShowsDarkOnLoadWithDarkBackground(): Promise<void> {
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').tagName"), 'BUTTON');
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').title"), 'Dark/Light');
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'dark');
    assert.equal(await executeExpression(getBodyBackgroundExpression()), 'rgb(30, 30, 30)');
}

async function test_assertDarkModeOnRendersFlowchartNodeTextBlack(): Promise<void> {
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'dark');
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram .node .nodeLabel p')).color"), 'rgb(0, 0, 0)');
}

async function test_assertThemeButtonClickChangesToLightAndTheNextClickToDark(): Promise<void> {
    await executeExpression(getClickThemeButtonExpression());
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'light');
    assert.equal(await executeExpression(getBodyBackgroundExpression()), 'rgb(255, 255, 255)');
    await executeExpression(getClickThemeButtonExpression());
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'dark');
    assert.equal(await executeExpression(getBodyBackgroundExpression()), 'rgb(30, 30, 30)');
}

async function test_assertLightThemeChoiceStaysAfterAReload(): Promise<void> {
    await executeExpression(getClickThemeButtonExpression());
    await refreshPage();
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'light');
    assert.equal(await executeExpression(getBodyBackgroundExpression()), 'rgb(255, 255, 255)');
    // All test files share this browser, so the stored choice must not stay.
    await executeExpression("localStorage.removeItem('theme')");
    await refreshPage();
    assert.equal(await executeExpression(getThemeButtonTextExpression()), 'dark');
}

function getMaskColor() {
    return executeExpression(
        "getComputedStyle(document.querySelector('#phoneDiagram .phone-decision-past'), '::after').backgroundColor"
    );
}

function setDarkMode(on: boolean) {
    return executeExpression(`(() => { if (document.body.classList.contains('dark') !== ${on}) ${getClickThemeButtonExpression()}; })()`);
}

function setDarkModeOn() {
    return setDarkMode(true);
}

async function renderPastDecisionInPhoneDiagram(): Promise<void> {
    await executeExpression("loadDiagram('accountability.mmd')");
    // await waitMilliseconds(500);
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_THEM_DONE_SPEAKING_Y"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    // await waitMilliseconds(400);
    await waitForExpression("document.querySelector('#phoneDiagram .phone-decision-past') !== null");
}

async function test_assertMaskedDecisionColorFollowsDarkMode(): Promise<void> {
    await renderPastDecisionInPhoneDiagram();
    await setDarkMode(true);
    // await waitMilliseconds(400);
    assert.equal(await getMaskColor(), 'rgba(255, 255, 255, 0.55)');
    await setDarkMode(false);
    // await waitMilliseconds(400);
    assert.equal(await getMaskColor(), 'rgba(0, 0, 0, 0.55)');
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    // await setDark(true);
    // await waitMilliseconds(400);
    await executeAndWaitForRender(setDarkModeOn);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_theme_button_shows_dark_on_load_with_dark_background', test_assertThemeButtonShowsDarkOnLoadWithDarkBackground);
    test('test_dark_mode_on_renders_flowchart_node_text_black', test_assertDarkModeOnRendersFlowchartNodeTextBlack);
    test('test_theme_button_click_changes_to_light_and_the_next_click_to_dark', test_assertThemeButtonClickChangesToLightAndTheNextClickToDark);
    test('test_light_theme_choice_stays_after_a_reload', test_assertLightThemeChoiceStaysAfterAReload);
    test('test_masked_decision_color_follows_dark_mode', test_assertMaskedDecisionColorFollowsDarkMode);
}

if (import.meta.main) {
    main();
}
