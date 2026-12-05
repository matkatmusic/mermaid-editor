import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";

function getZoomChoiceIds() {
    // const ZOOM_CHOICE_IDS = ["zoomInBtn", "zoomOutBtn", "zoomResetBtn"];
    return ["zoomInBtn", "zoomOutBtn", "zoomToFitBtn", "zoomResetBtn"];
}

function buildTallChainText() {
    const tallChainLength = 250;
    const lines = ["flowchart TD"];
    // The editor accepts a link only between nodes that have their own declaration line.
    for (let index = 0; index < tallChainLength; index++)
        lines.push(`  B_${index}["Step ${index}"]`);
    for (let index = 0; index < tallChainLength - 1; index++)
        lines.push(`  B_${index} --> B_${index + 1}`);
    return lines.join("\n");
}

function executeButtonClick(buttonId: string) {
    return executeExpression(`document.getElementById('${buttonId}').click()`);
}

async function readZoomPercent() {
    return Number.parseInt(await readZoomLabel(), 10);
}

async function readDiagramFit() {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const pane = document.getElementById('output');
        const paneRect = pane.getBoundingClientRect();
        const rect = document.querySelector('#diagram svg').getBoundingClientRect();
        const isWhole = rect.left >= paneRect.left && rect.top >= paneRect.top && rect.right <= paneRect.left + pane.clientWidth && rect.bottom <= paneRect.top + pane.clientHeight;
        return { isWhole, largestShare: Math.max(rect.width / pane.clientWidth, rect.height / pane.clientHeight) };
    })())`)) as { isWhole: boolean; largestShare: number };
}

async function resetToFullSize() {
    await resetEditorFixture();
    await executeExpression("document.getElementById('zoomResetBtn').click(); document.getElementById('mainZoomControls').open = false");
}

async function readShownChoiceIds(): Promise<string[]> {
    return JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#mainZoomControls button')].filter((each) => each.checkVisibility()).map((each) => each.id))"));
}

function readZoomLabel() {
    return executeExpression<string>("document.getElementById('zoomLevel').textContent");
}

async function assertHeaderShowsOnlyZoomLabelWhileMenuClosed() {
    await resetToFullSize();
    assert.equal(await executeExpression("document.getElementById('zoomLevel').checkVisibility()"), true);
    assert.equal(await readZoomLabel(), "100%");
    assert.deepEqual(await readShownChoiceIds(), []);
}

async function assertClickOnZoomLabelOpensMenuWithZoomChoices() {
    await resetToFullSize();
    await dispatchClickWithMouse("#zoomLevel");
    await waitForExpression("document.getElementById('mainZoomControls').open");
    assert.deepEqual(await readShownChoiceIds(), getZoomChoiceIds());
    assert.deepEqual(JSON.parse(await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#zoomMenuItems button')].map((each) => each.textContent))")), ["Zoom in", "Zoom out", "Zoom to fit", "Reset Zoom"]);
}

async function assertZoomOutStopsAt5Percent() {
    await resetToFullSize();
    for (let press = 0; press < 12; press++)
        await executeButtonClick("zoomOutBtn");
    assert.equal(await readZoomLabel(), "5%");
    assert.equal(await executeExpression("document.getElementById('zoomOutBtn').disabled"), true);
}

async function assertZoomToFitShowsVeryLargeDiagramCompleteBelow5Percent() {
    await resetToFullSize();
    await setEditorSource(buildTallChainText());
    await executeButtonClick("zoomToFitBtn");
    const fittedPercent = await readZoomPercent();
    assert.ok(fittedPercent < 5, `${fittedPercent}%`);
    assert.equal((await readDiagramFit()).isWhole, true);
    // Zoom out does nothing below the limit; Zoom in goes up by the usual step.
    await executeButtonClick("zoomOutBtn");
    assert.equal(await readZoomPercent(), fittedPercent);
    await executeButtonClick("zoomInBtn");
    assert.equal(await readZoomPercent(), fittedPercent + 10);
}

async function assertZoomToFitMakesSmallDiagramLargerThan100Percent() {
    await resetToFullSize();
    await setEditorSource('flowchart TD\n  B_ONE["One"]\n  B_TWO["Two"]\n  B_THREE["Three"]\n  B_FOUR["Four"]\n  B_ONE --> B_TWO\n  B_TWO --> B_THREE\n  B_THREE --> B_FOUR');
    await executeButtonClick("zoomToFitBtn");
    assert.ok(await readZoomPercent() > 100, await readZoomLabel());
    const fit = await readDiagramFit();
    assert.equal(fit.isWhole, true);
    assert.ok(fit.largestShare > 0.9, JSON.stringify(fit));
}

async function assertZoomToFitStopsAt400Percent() {
    await resetToFullSize();
    await setEditorSource('flowchart TD\n  B_ONE["One"]');
    await executeButtonClick("zoomToFitBtn");
    assert.equal(await readZoomLabel(), "400%");
    assert.equal((await readDiagramFit()).isWhole, true);
}

async function assertZoomInInMenuChangesZoomLabelAndClosesMenu() {
    await resetToFullSize();
    await dispatchClickWithMouse("#zoomLevel");
    await waitForExpression("document.getElementById('mainZoomControls').open");
    await dispatchClickWithMouse("#zoomInBtn");
    assert.equal(await readZoomLabel(), "110%");
    assert.equal(await executeExpression("document.getElementById('mainZoomControls').open"), false);
}

async function assertZoomMenuIsDrawnAboveDiagram() {
    await resetToFullSize();
    await dispatchClickWithMouse("#zoomLevel");
    await waitForExpression("document.getElementById('mainZoomControls').open");
    for (const buttonId of ["zoomInBtn", "zoomOutBtn"]) {
        assert.equal(await executeExpression(`(() => {
            const button = document.getElementById('${buttonId}');
            const rect = button.getBoundingClientRect();
            return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) === button;
        })()`), true, buttonId);
    }
}

function registerZoomMenuTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_header_shows_only_the_zoom_label_while_the_zoom_menu_is_closed", assertHeaderShowsOnlyZoomLabelWhileMenuClosed);
    test("test_a_click_on_the_zoom_label_opens_a_menu_with_the_zoom_choices", assertClickOnZoomLabelOpensMenuWithZoomChoices);
    test("test_zoom_out_stops_at_5_percent", assertZoomOutStopsAt5Percent);
    test("test_zoom_to_fit_shows_a_very_large_diagram_complete_below_5_percent", assertZoomToFitShowsVeryLargeDiagramCompleteBelow5Percent);
    test("test_zoom_to_fit_makes_a_small_diagram_larger_than_100_percent", assertZoomToFitMakesSmallDiagramLargerThan100Percent);
    test("test_zoom_to_fit_stops_at_400_percent", assertZoomToFitStopsAt400Percent);
    test("test_zoom_in_in_the_zoom_menu_changes_the_zoom_label_and_closes_the_menu", assertZoomInInMenuChangesZoomLabelAndClosesMenu);
    test("test_the_zoom_menu_is_drawn_above_the_diagram", assertZoomMenuIsDrawnAboveDiagram);
}

describe("zoom menu", registerZoomMenuTests);
