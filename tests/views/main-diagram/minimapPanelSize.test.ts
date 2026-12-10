import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { setEditorSource } from "../../editorHelpers.ts";
import { buildChainText,readMinimapSizes, resetEditorAndOpenMinimap } from "./minimapHelpers.ts";

async function assertATallDiagramGivesAPanelNarrowerThanHigh() {
    await resetEditorAndOpenMinimap();
    const sizes = await readMinimapSizes();
    assert.ok(sizes.panelWidth < sizes.panelHeight, JSON.stringify(sizes));
}

async function assertAWideDiagramGivesAPanelWiderThanHigh() {
    await resetEditorAndOpenMinimap();
    await setEditorSource(buildChainText().replace("flowchart TD", "flowchart LR"));
    const sizes = await readMinimapSizes();
    assert.ok(sizes.panelWidth > sizes.panelHeight, JSON.stringify(sizes));
}

function createScaledPanelTestBody(direction: string) {
    return async function assertThePanelIsTheScaledDiagramWithSixPixelsAround() {
        await resetEditorAndOpenMinimap();
        await setEditorSource(buildChainText().replace("flowchart TD", `flowchart ${direction}`));
        const sizes = await readMinimapSizes();
        const scale = Math.min(320 / sizes.diagramWidth, 224 / sizes.diagramHeight);
        assert.ok(Math.abs(sizes.mapWidth - sizes.diagramWidth * scale) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.mapHeight - sizes.diagramHeight * scale) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.panelWidth - sizes.mapWidth - 12) <= 1, JSON.stringify(sizes));
        assert.ok(Math.abs(sizes.panelHeight - sizes.mapHeight - 12) <= 1, JSON.stringify(sizes));
    };
}

async function assertASmallDrawingGivesAPanelOfItsOwnSizeWithSixPixelsAround() {
    await resetEditorAndOpenMinimap();
    await setEditorSource('flowchart TD\n  B_0["Step 0"]');
    const sizes = await readMinimapSizes();
    assert.ok(sizes.diagramWidth < 320, JSON.stringify(sizes));
    assert.ok(sizes.diagramHeight < 224, JSON.stringify(sizes));
    assert.ok(Math.abs(sizes.panelWidth - sizes.diagramWidth - 12) <= 1, JSON.stringify(sizes));
    assert.ok(Math.abs(sizes.panelHeight - sizes.diagramHeight - 12) <= 1, JSON.stringify(sizes));
}

async function assertEveryBlockAndArrowHasTheSameGreyOnADarkerGreyPanel() {
    await resetEditorAndOpenMinimap();
    const colors = await executeExpression<{ panel: string; shapes: string[] }>("(() => ({ panel: getComputedStyle(document.getElementById('minimap')).backgroundColor, shapes: [...new Set([...document.querySelectorAll('#minimapShapes *')].map((each) => getComputedStyle(each).stroke))] }))()");
    assert.equal(await executeExpression("document.body.classList.contains('dark')"), true);
    assert.deepEqual(colors, { panel: "rgb(37, 37, 43)", shapes: ["rgb(95, 95, 102)"] });
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_tall_diagram_gives_a_minimap_panel_that_is_narrower_than_high", assertATallDiagramGivesAPanelNarrowerThanHigh);
    test("test_a_wide_diagram_gives_the_open_minimap_a_panel_that_is_wider_than_high", assertAWideDiagramGivesAPanelWiderThanHigh);
    for (const direction of ["TD", "LR"]) {
        test(`test_the_minimap_panel_is_the_scaled_${direction}_diagram_with_6_pixels_around_it`, createScaledPanelTestBody(direction));
    }
    test("test_a_drawing_smaller_than_the_limit_gives_a_minimap_panel_of_its_own_size_with_6_pixels_around_it", assertASmallDrawingGivesAPanelOfItsOwnSizeWithSixPixelsAround);
    test("test_every_block_and_arrow_of_the_minimap_has_the_same_grey_on_a_darker_grey_panel", assertEveryBlockAndArrowHasTheSameGreyOnADarkerGreyPanel);
}

if (import.meta.main) {
    main();
}
