import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url);

const WINDOW_WIDTH = 1500;
const ONE_LINE_HEADER_MAX_HEIGHT = 36;

async function startAtWideWindow() {
    await send("Emulation.setDeviceMetricsOverride", { width: WINDOW_WIDTH, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeExpression("loadDiagram('accountability.mmd')");
}

async function chooseFilteredRouteView(view: string) {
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

for (const view of ["all", "downstream", "onePath"]) {
    test(`test_all_header_parts_sit_on_one_line_in_the_${view}_view`, async () => {
        await startAtWideWindow();
        await chooseFilteredRouteView(view);
        const line = await readHeaderLine();
        await chooseFilteredRouteView("all");
        assert.ok(line.middleSpread <= 1, JSON.stringify(line));
        assert.ok(line.height <= ONE_LINE_HEADER_MAX_HEIGHT, JSON.stringify(line));
        assert.ok(line.rightEdge <= WINDOW_WIDTH, JSON.stringify(line));
    });
}

test("test_header_buttons_menus_and_labels_use_one_small_font_size", async () => {
    await startAtWideWindow();
    const sizes = JSON.parse(await executeExpression<string>("JSON.stringify([...new Set([...document.querySelectorAll('#header button:not(#searchClearBtn), #header summary, #header input[type=text], #header select, #header label, #header span, #header output')].map((each) => getComputedStyle(each).fontSize))])"));
    assert.deepEqual(sizes, ["11px"]);
});

async function readFileName() {
    return JSON.parse(await executeExpression<string>("JSON.stringify({ name: document.getElementById('currentFileName').textContent, tooltip: document.getElementById('currentFileName').title })")) as { name: string; tooltip: string };
}

test("test_a_loaded_diagram_shows_its_name_with_the_full_path_as_its_tooltip", async () => {
    await startAtWideWindow();
    const fileName = await readFileName();
    assert.equal(fileName.name, "accountability.mmd");
    assert.ok(fileName.tooltip.startsWith("/"), fileName.tooltip);
    assert.ok(fileName.tooltip.endsWith("/accountability.mmd"), fileName.tooltip);
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), false);
});

test("test_an_opened_file_shows_its_name_with_the_full_path_as_its_tooltip", async () => {
    await startAtWideWindow();
    await executeExpression("showOpenedFile('/tmp/header-one-line.mmd', codeBox.value)");
    await waitForExpression("document.getElementById('currentFileName').textContent === 'header-one-line.mmd'");
    assert.equal((await readFileName()).tooltip, "/tmp/header-one-line.mmd");
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), false);
});

test("test_a_message_shows_below_the_header_without_moving_the_diagram_and_then_goes_away", async () => {
    await startAtWideWindow();
    const readOutputTop = "document.getElementById('output').getBoundingClientRect().top";
    const outputTopBefore = await executeExpression(readOutputTop);
    await executeExpression("document.getElementById('saveBtn').click()");
    await waitForExpression("document.getElementById('status').textContent === 'Saved accountability.mmd'");
    assert.equal(await executeExpression("document.getElementById('status').checkVisibility()"), true);
    assert.equal(await executeExpression("document.getElementById('status').getBoundingClientRect().top >= document.getElementById('header').getBoundingClientRect().bottom"), true);
    assert.equal(await executeExpression(readOutputTop), outputTopBefore);
    await waitForExpression("!document.getElementById('status').checkVisibility()");
});
