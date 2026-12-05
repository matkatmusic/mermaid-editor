import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";

function getWindowWidth() {
    return 1500;
}

function getOneLineHeaderMaxHeight() {
    return 36;
}

async function resetToWideWindow() {
    await send("Emulation.setDeviceMetricsOverride", { width: getWindowWidth(), height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("loadDiagram('accountability.mmd')");
}

async function selectFilteredRouteView(view: string) {
    await executeExpression(`(() => { const select = document.getElementById('filteredRouteViewSelect'); select.value = '${view}'; select.dispatchEvent(new Event('change')); })()`);
}

async function readHeaderLine() {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const header = document.getElementById('header');
        const parts = [...header.children].filter((each) => each.id !== 'status' && each.checkVisibility()).map((each) => each.getBoundingClientRect());
        const middles = parts.map((each) => each.top + each.height / 2);
        return { height: header.getBoundingClientRect().height, middleSpread: Math.max(...middles) - Math.min(...middles), rightEdge: Math.max(...parts.map((each) => each.right)) };
    })())`)) as { height: number; middleSpread: number; rightEdge: number };
}

function createOneLineTestForView(view: string) {
    return async function assertAllHeaderPartsSitOnOneLine() {
        await resetToWideWindow();
        await selectFilteredRouteView(view);
        const line = await readHeaderLine();
        await selectFilteredRouteView("all");
        assert.ok(line.middleSpread <= 1, JSON.stringify(line));
        assert.ok(line.height <= getOneLineHeaderMaxHeight(), JSON.stringify(line));
        assert.ok(line.rightEdge <= getWindowWidth(), JSON.stringify(line));
    };
}

async function assertHeaderControlsUseOneSmallFontSize() {
    await resetToWideWindow();
    const sizes = JSON.parse(await executeExpression<string>("JSON.stringify([...new Set([...document.querySelectorAll('#header button:not(#searchClearBtn), #header summary, #header input[type=text], #header select, #header label, #header span, #header output')].map((each) => getComputedStyle(each).fontSize))])"));
    assert.deepEqual(sizes, ["11px"]);
}

async function readFileName() {
    return JSON.parse(await executeExpression<string>("JSON.stringify({ name: document.getElementById('currentFileName').textContent, tooltip: document.getElementById('currentFileName').title })")) as { name: string; tooltip: string };
}

async function assertLoadedDiagramShowsItsNameWithFullPathTooltip() {
    await resetToWideWindow();
    const fileName = await readFileName();
    assert.equal(fileName.name, "accountability.mmd");
    assert.ok(fileName.tooltip.startsWith("/"), fileName.tooltip);
    assert.ok(fileName.tooltip.endsWith("/accountability.mmd"), fileName.tooltip);
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), false);
}

async function assertOpenedFileShowsItsNameWithFullPathTooltip() {
    await resetToWideWindow();
    await executeExpression("renderOpenedFile('/tmp/header-one-line.mmd', codeBox.value)");
    await waitForExpression("document.getElementById('currentFileName').textContent === 'header-one-line.mmd'");
    assert.equal((await readFileName()).tooltip, "/tmp/header-one-line.mmd");
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), false);
}

async function assertMessageShowsBelowHeaderWithoutMovingDiagramAndGoesAway() {
    await resetToWideWindow();
    const readOutputTop = "document.getElementById('output').getBoundingClientRect().top";
    const outputTopBefore = await executeExpression(readOutputTop);
    await executeExpression("document.getElementById('saveBtn').click()");
    await waitForExpression("document.getElementById('status').textContent === 'Saved accountability.mmd'");
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), true);
    assert.equal(await executeExpression("document.getElementById('status').getBoundingClientRect().top >= document.getElementById('header').getBoundingClientRect().bottom"), true);
    assert.equal(await executeExpression(readOutputTop), outputTopBefore);
    await waitForExpression("!document.getElementById('status').checkVisibility()");
}

function main() {
    registerBrowserHooks(import.meta.url);
    for (const view of ["all", "downstream", "onePath"]) {
        test(`test_all_header_parts_sit_on_one_line_in_the_${view}_view`, createOneLineTestForView(view));
    }
    test("test_header_buttons_menus_and_labels_use_one_small_font_size", assertHeaderControlsUseOneSmallFontSize);
    test("test_a_loaded_diagram_shows_its_name_with_the_full_path_as_its_tooltip", assertLoadedDiagramShowsItsNameWithFullPathTooltip);
    test("test_an_opened_file_shows_its_name_with_the_full_path_as_its_tooltip", assertOpenedFileShowsItsNameWithFullPathTooltip);
    test("test_a_message_shows_below_the_header_without_moving_the_diagram_and_then_goes_away", assertMessageShowsBelowHeaderWithoutMovingDiagramAndGoesAway);
}

if (import.meta.main) {
    main();
}
