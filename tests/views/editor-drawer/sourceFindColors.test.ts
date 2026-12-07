import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getFindPanelSelector, openFindPanelFromSource, resetEditorForFindTest } from "./sourceFindHelpers.ts";

async function setDarkMode(isDark: boolean) {
    await executeExpression(`(() => { if (document.body.classList.contains('dark') !== ${isDark}) document.getElementById('lightDarkModeBtn').click(); })()`);
}

async function readVariableColor(variableName: string) {
    return executeExpression<string>(`(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.color = 'var(${variableName})';
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    })()`);
}

async function readShownStyle(selector: string, propertyName: string) {
    return executeExpression<string>(`getComputedStyle(document.querySelector('${selector}')).${propertyName}`);
}

async function assertFindPanelHasPageColors() {
    const background = await readVariableColor("--bg");
    const lightBackground = await readVariableColor("--bg-light");
    const text = await readVariableColor("--text");
    const line = await readVariableColor("--line");
    assert.equal(await readShownStyle("#code .cm-panels", "backgroundColor"), lightBackground);
    assert.equal(await readShownStyle(`${getFindPanelSelector()} input[name=search]`, "backgroundColor"), background);
    assert.equal(await readShownStyle(`${getFindPanelSelector()} input[name=search]`, "color"), text);
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=replaceAll]`, "backgroundColor"), lightBackground);
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=replaceAll]`, "color"), text);
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=replaceAll]`, "borderTopColor"), line);
    // Step: the close button is plain: no background and no border.
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=close]`, "backgroundColor"), "rgba(0, 0, 0, 0)");
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=close]`, "borderTopStyle"), "none");
    assert.equal(await readShownStyle(`${getFindPanelSelector()} button[name=close]`, "color"), text);
}

async function assertFindBoxColorsFollowLightAndDarkMode() {
    // Scenario: the find box has the page colors in both modes.
    await resetEditorForFindTest();
    await openFindPanelFromSource();
    // Step: dark mode.
    await setDarkMode(true);
    await assertFindPanelHasPageColors();
    // Step: light mode.
    await setDarkMode(false);
    await assertFindPanelHasPageColors();
    await setDarkMode(true);
}

function registerFindColorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_find_box_colors_follow_light_and_dark_mode", assertFindBoxColorsFollowLightAndDarkMode);
}

describe("source find colors", registerFindColorTests);
