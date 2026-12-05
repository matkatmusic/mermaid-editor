import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getLevelDiagram(): string {
    return `flowchart TD
  %% ==props==: {"blockId":"B_ONE","level":3}
  %% ==props==: {"blockId":"B_TWO","level":5}
  B_ONE["done;"]
  B_TWO["Wait; then go;"]
  classDef Pink fill:#ffc0cb,stroke:#000000
  class B_ONE Pink`;
}

function getBadgeColors() {
    return { background: "rgb(26, 26, 26)", border: "rgb(255, 255, 255)", borderWidth: "1px", text: "rgb(255, 255, 255)" };
}

function toggleLightDarkMode() {
    return executeExpression("document.getElementById('lightDarkModeBtn').click()");
}

async function renderLevelDiagramInTheme(isDark: boolean) {
    await resetEditorFixture();
    const isShownDark = await executeExpression<boolean>("document.body.classList.contains('dark')");
    if (isShownDark !== isDark)
        await executeAndWaitForRender(toggleLightDarkMode);
    await setEditorSource(getLevelDiagram());
}

function readBadgeLook(id: string) {
    return executeExpression(`(() => {
        const look = getComputedStyle(document.querySelector('#diagram g.node[id*="flowchart-${id}-"] .level-badge'));
        return { background: look.backgroundColor, border: look.borderTopColor, borderWidth: look.borderTopWidth, text: look.color, fontSize: look.fontSize };
    })()`);
}

function readDrawnLabel(id: string) {
    return executeExpression(`document.querySelector('#diagram g.node[id*="flowchart-${id}-"] .nodeLabel').textContent.trim()`);
}

function registerThemeTests(isDark: boolean): void {
    async function test_assertClassedBlockBadgeHasItsColors(): Promise<void> {
        await renderLevelDiagramInTheme(isDark);
        assert.deepEqual(await readBadgeLook("B_ONE"), { ...getBadgeColors(), fontSize: "12px" });
    }

    async function test_assertUnclassedBlockBadgeHasItsColors(): Promise<void> {
        await renderLevelDiagramInTheme(isDark);
        assert.deepEqual(await readBadgeLook("B_TWO"), { ...getBadgeColors(), fontSize: "14px" });
    }

    test(`test_the_level_badge_of_a_classed_block_has_its_colors_when_dark_is_${isDark}`, test_assertClassedBlockBadgeHasItsColors);
    test(`test_the_level_badge_of_an_unclassed_block_has_its_colors_when_dark_is_${isDark}`, test_assertUnclassedBlockBadgeHasItsColors);
}

function registerLevelFontTest(level: number): void {
    async function test_assertBadgeFontMatchesLevel(): Promise<void> {
        await renderLevelDiagramInTheme(true);
        await setEditorSource(getLevelDiagram().replace('"level":3', `"level":${level}`));
        assert.deepEqual(await readBadgeLook("B_ONE"), { ...getBadgeColors(), fontSize: `${9 + level}px` });
    }

    test(`test_the_level_badge_font_of_level_${level}_is_${9 + level}px`, test_assertBadgeFontMatchesLevel);
}

function registerDrawnLabelTest(id: string, drawnLabel: string): void {
    async function test_assertDrawsEveryCharacterOfBlockText(): Promise<void> {
        await renderLevelDiagramInTheme(true);
        assert.equal(await readDrawnLabel(id), drawnLabel);
    }

    test(`test_a_block_with_a_level_draws_every_character_of_the_text_of_${id}`, test_assertDrawsEveryCharacterOfBlockText);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const isDark of [true, false]) {
        registerThemeTests(isDark);
    }
    for (const level of [1, 2, 3, 4, 5]) {
        registerLevelFontTest(level);
    }
    registerDrawnLabelTest("B_ONE", "⇧3done;");
    registerDrawnLabelTest("B_TWO", "⇧5Wait; then go;");
}

if (import.meta.main) {
    main();
}
