import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const LEVEL_DIAGRAM = `flowchart TD
  %% ==props==: {"blockId":"B_ONE","level":3}
  %% ==props==: {"blockId":"B_TWO","level":5}
  B_ONE["done;"]
  B_TWO["Wait; then go;"]
  classDef Pink fill:#ffc0cb,stroke:#000000
  class B_ONE Pink`;

async function drawLevelDiagramInTheme(isDark: boolean) {
    await resetEditorFixture();
    const isShownDark = await executeExpression<boolean>("document.body.classList.contains('dark')");
    if (isShownDark !== isDark)
        await executeAndWaitForRender(() => executeExpression("document.getElementById('lightDarkModeBtn').click()"));
    await setEditorSource(LEVEL_DIAGRAM);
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

const BADGE_COLORS = { background: "rgb(26, 26, 26)", border: "rgb(255, 255, 255)", borderWidth: "1px", text: "rgb(255, 255, 255)" };

for (const isDark of [true, false]) {
    test(`test_the_level_badge_of_a_classed_block_has_its_colors_when_dark_is_${isDark}`, async () => {
        await drawLevelDiagramInTheme(isDark);
        assert.deepEqual(await readBadgeLook("B_ONE"), { ...BADGE_COLORS, fontSize: "12px" });
    });

    test(`test_the_level_badge_of_an_unclassed_block_has_its_colors_when_dark_is_${isDark}`, async () => {
        await drawLevelDiagramInTheme(isDark);
        assert.deepEqual(await readBadgeLook("B_TWO"), { ...BADGE_COLORS, fontSize: "14px" });
    });
}

for (const level of [1, 2, 3, 4, 5]) {
    test(`test_the_level_badge_font_of_level_${level}_is_${9 + level}px`, async () => {
        await drawLevelDiagramInTheme(true);
        await setEditorSource(LEVEL_DIAGRAM.replace('"level":3', `"level":${level}`));
        assert.deepEqual(await readBadgeLook("B_ONE"), { ...BADGE_COLORS, fontSize: `${9 + level}px` });
    });
}

for (const [id, drawnLabel] of [["B_ONE", "⇧3done;"], ["B_TWO", "⇧5Wait; then go;"]]) {
    test(`test_a_block_with_a_level_draws_every_character_of_the_text_of_${id}`, async () => {
        await drawLevelDiagramInTheme(true);
        assert.equal(await readDrawnLabel(id), drawnLabel);
    });
}
