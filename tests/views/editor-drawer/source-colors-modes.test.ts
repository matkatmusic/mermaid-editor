import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getTestDiagram() {
    return [
        "flowchart TD",
        "  %% note",
        "  %% ==props==: {\"blockId\":\"B_A\"}",
        "  B_A[\"first block\"]",
        "  B_B[second]",
        "  B_A --> |yes| B_B",
        "  classDef big fill:#eee",
        "  class B_A big",
    ].join("\n");
}

// Writes the source with no input event, so no other part of the page writes the source afterwards.
async function writeSource(source: string) {
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(source)}`);
    await waitForTwoFrames();
}

// null means: no colored page element reads exactly this text.
async function readShownColor(text: string) {
    return executeExpression<string | null>(`(() => {
        const span = [...document.querySelectorAll('#code .cm-content span')].find((element) => element.textContent === ${JSON.stringify(text)});
        if (!span)
            return null;
        return getComputedStyle(span).color;
    })()`);
}

async function setDarkMode(isDark: boolean) {
    await executeExpression(`(() => { if (document.body.classList.contains('dark') !== ${isDark}) document.getElementById('lightDarkModeBtn').click(); })()`);
}

async function readFourKindColors() {
    const colors: string[] = [];
    for (const text of ["%% note", "flowchart", "B_B", "second"]) {
        const color = await readShownColor(text);
        assert.ok(color, text);
        colors.push(color);
    }
    return colors;
}

async function assertFourKindsHaveFourDifferentColorsInLightAndDarkMode() {
    // Scenario: the 4 kinds are easy to tell apart in both modes.
    await writeSource(getTestDiagram());
    // Step: 4 different colors in dark mode.
    await setDarkMode(true);
    const darkColors = await readFourKindColors();
    assert.equal(new Set(darkColors).size, 4, darkColors.join(" "));
    // Step: 4 different colors in light mode, each one not the same as its dark color.
    await setDarkMode(false);
    const lightColors = await readFourKindColors();
    await setDarkMode(true);
    assert.equal(new Set(lightColors).size, 4, lightColors.join(" "));
    for (const [index, lightColor] of lightColors.entries())
        assert.notEqual(lightColor, darkColors[index]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_four_kinds_have_four_different_colors_in_light_and_dark_mode", assertFourKindsHaveFourDifferentColorsInLightAndDarkMode);
}

if (import.meta.main) {
    main();
}
