import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForFunction } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { EDITOR_FIXTURE_NAME, editorFixtureSource } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filtered-route-view-helpers.ts";

registerBrowserHooks(import.meta.url);

const IS_PHONE_VISIBLE = "document.getElementById('phoneWorkspace').checkVisibility()";
const READ_DIAGRAM_WIDTH = "document.getElementById('output').getBoundingClientRect().width";
const READ_INSPECTOR_SIZES = "JSON.stringify([...new Set([...document.querySelectorAll('#nodeInspector label, #nodeInspector span, #nodeInspector input, #nodeInspector textarea, #nodeInspector select, #nodeInspector #classPickerBtn')].filter((each) => each.checkVisibility() && !each.classList.contains('inspector-hint')).map((each) => getComputedStyle(each).fontSize))])";
const READ_DRAWER_SIZES = "JSON.stringify([...new Set([...document.querySelectorAll('#code .cm-line, #code .cm-lineNumbers .cm-gutterElement')].map((each) => getComputedStyle(each).fontSize))])";
// The largest distance between the top of a shown line number and the top of its line.
const READ_LINE_NUMBER_OFFSET = `(() => {
    const numberTops = [...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].filter((each) => each.style.visibility !== 'hidden').map((each) => each.getBoundingClientRect().top);
    const lineTops = [...document.querySelectorAll('#code .cm-line')].map((each) => each.getBoundingClientRect().top);
    return Math.max(...lineTops.map((top, index) => Math.abs(top - numberTops[index])));
})()`;

async function reloadPage() {
    await send("Page.navigate", { url: `http://localhost:${SERVER_PORT}` });
    await waitForFunction("loadDiagram");
    await waitForExpression("state.watcher !== null");
}

async function startAtDefaults() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await reloadPage();
    await openEditorDrawer();
    await resetEditorFixture();
}

async function readFileText(name: string) {
    return (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`)).text();
}

function waitForTextInFile(name: string, text: string) {
    return waitForExpression(`fetch('/api/diagrams/${name}').then((response) => response.text()).then((fileText) => fileText.includes(${JSON.stringify(text)}))`);
}

// Writes the editor fixture under another name, with these keys added to its saved view block, and opens it.
async function openFileWithViewChoices(name: string, choices: object) {
    const text = editorFixtureSource.replace('%% {"fileFormatVersion":2,', `%% {"fileFormatVersion":2,${JSON.stringify(choices).slice(1, -1)},`);
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${name}`, { method: "PUT", body: text });
    await executeExpression(`loadDiagram('${name}')`);
}

function readShownViewChoices() {
    return executeExpression<string>(`[${IS_PHONE_VISIBLE}, getComputedStyle(document.querySelector('#code .cm-line')).fontSize, getComputedStyle(document.getElementById('nodeInspector')).fontSize, document.getElementById('drawerFontSizeSelect').value, document.getElementById('inspectorFontSizeSelect').value].join(' ')`);
}

const FIRST_VIEW_CHOICES = "true 12px 11px 12 11";

function chooseFontSize(selectId: string, size: number) {
    return executeExpression(`(() => { const select = document.getElementById('${selectId}'); select.value = '${size}'; select.dispatchEvent(new Event('change')); })()`);
}

async function readList(expression: string): Promise<string[]> {
    return JSON.parse(await executeExpression<string>(expression)) as string[];
}

function readStyle(selector: string) {
    return executeExpression<string>(`(() => { const style = getComputedStyle(document.querySelector('${selector}')); return [style.fontSize, style.padding, style.borderStyle, style.borderRadius, style.backgroundColor, style.color].join('|'); })()`);
}

test("test_a_file_without_the_view_keys_shows_the_phone_view_and_the_first_font_sizes", async () => {
    await startAtDefaults();
    await openFileWithViewChoices("view-choices-other.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await resetEditorFixture();
    assert.equal(await readShownViewChoices(), FIRST_VIEW_CHOICES);
});

test("test_two_files_with_different_view_keys_each_show_their_own_values", async () => {
    await startAtDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    assert.equal(await readShownViewChoices(), "false 15px 16px 15 16");
    await openFileWithViewChoices("view-choices-b.mmd", { phoneViewShown: true, drawerFontSizePx: 13, inspectorFontSizePx: 14 });
    assert.equal(await readShownViewChoices(), "true 13px 14px 13 14");
    await executeExpression("loadDiagram('view-choices-a.mmd')");
    assert.equal(await readShownViewChoices(), "false 15px 16px 15 16");
});

test("test_hand_written_view_keys_stay_in_the_file_after_a_save", async () => {
    await startAtDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await dispatchNodeClick("Q_Q1");
    await waitForTextInFile("view-choices-a.mmd", '"lastSelectedNodeId":"Q_Q1"');
    assert.ok((await readFileText("view-choices-a.mmd")).includes('"phoneViewShown":false,"drawerFontSizePx":15,"inspectorFontSizePx":16'));
});

test("test_a_new_diagram_shows_the_phone_view_and_the_first_font_sizes", async () => {
    await startAtDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
    await executeExpression("document.getElementById('newBtn').click()");
    await waitForExpression(`${IS_PHONE_VISIBLE} && document.getElementById('drawerFontSizeSelect').value === '12' && document.getElementById('inspectorFontSizeSelect').value === '11'`);
});

test("test_a_click_on_the_phone_button_hides_the_phone_view_and_widens_the_diagram_area", async () => {
    await startAtDefaults();
    const widthBefore = await executeExpression<number>(READ_DIAGRAM_WIDTH);
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression(IS_PHONE_VISIBLE), false);
    assert.ok(await executeExpression<number>(READ_DIAGRAM_WIDTH) > widthBefore + 100);
});

test("test_a_second_click_on_the_phone_button_shows_the_phone_view_again", async () => {
    await startAtDefaults();
    await dispatchClickWithMouse("#phoneViewBtn");
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression(IS_PHONE_VISIBLE), true);
});

test("test_a_hidden_phone_view_is_saved_in_the_file_and_stays_hidden_at_the_next_open", async () => {
    await startAtDefaults();
    await dispatchClickWithMouse("#phoneViewBtn");
    await waitForTextInFile(EDITOR_FIXTURE_NAME, '"phoneViewShown":false');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${EDITOR_FIXTURE_NAME}')`);
    assert.equal(await executeExpression(IS_PHONE_VISIBLE), false);
});

test("test_the_phone_view_shows_its_blocks_after_a_file_opens_with_it_hidden", async () => {
    await startAtDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false });
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression("[...document.querySelectorAll('#phoneDiagram [data-node-id]')].some((each) => each.getBoundingClientRect().height > 0)"), true);
});

test("test_the_phone_button_has_the_text_Phone_and_the_style_of_the_dark_button", async () => {
    await startAtDefaults();
    assert.equal(await executeExpression("document.getElementById('phoneViewBtn').textContent"), "Phone");
    assert.equal(await readStyle("#phoneViewBtn"), await readStyle("#lightDarkModeBtn"));
});

test("test_the_phone_button_is_directly_to_the_left_of_the_dark_button", async () => {
    await startAtDefaults();
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').previousElementSibling.id"), "phoneViewBtn");
    const gap = await executeExpression<number>("document.getElementById('lightDarkModeBtn').getBoundingClientRect().left - document.getElementById('phoneViewBtn').getBoundingClientRect().right");
    assert.ok(gap >= 0, String(gap));
    assert.ok(gap <= 8, String(gap));
});

for (const view of ["all", "onePath"]) {
    test(`test_the_dark_button_is_the_last_part_at_the_right_edge_of_the_header_in_the_${view}_view`, async () => {
        await startAtDefaults();
        await executeExpression(`(() => { const select = document.getElementById('filteredRouteViewSelect'); select.value = '${view}'; select.dispatchEvent(new Event('change')); })()`);
        const gaps = await executeExpression<{ edge: number; nearest: number }>(`(() => {
            const button = document.getElementById('lightDarkModeBtn').getBoundingClientRect();
            const header = document.getElementById('header');
            const others = [...header.children].filter((each) => each.id !== 'status' && each.id !== 'lightDarkModeBtn' && each.checkVisibility()).map((each) => each.getBoundingClientRect().right);
            return { edge: header.getBoundingClientRect().right - button.right, nearest: button.left - Math.max(...others) };
        })()`);
        await executeExpression("(() => { const select = document.getElementById('filteredRouteViewSelect'); select.value = 'all'; select.dispatchEvent(new Event('change')); })()");
        assert.ok(Math.abs(gaps.edge - 8) <= 1, JSON.stringify(gaps));
        assert.ok(gaps.nearest >= 0, JSON.stringify(gaps));
    });
}

test("test_the_decision_arrows_sit_in_one_group_that_looks_like_the_undo_redo_group", async () => {
    await startAtDefaults();
    assert.equal(await executeExpression("document.getElementById('previousDecisionBtn').parentElement.id"), "decisionArrowControls");
    assert.equal(await executeExpression("document.getElementById('nextDecisionBtn').parentElement.id"), "decisionArrowControls");
    assert.equal(await readStyle("#decisionArrowControls"), await readStyle("#editorHistoryControls"));
    await executeExpression("document.getElementById('editorUndoBtn').disabled = false");
    assert.equal(await readStyle("#nextDecisionBtn"), await readStyle("#editorUndoBtn"));
});

test("test_the_node_inspector_labels_and_fields_use_the_header_button_font_size", async () => {
    await startAtDefaults();
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(READ_INSPECTOR_SIZES), ["11px"]);
});

for (const [selectId, defaultSize] of [["drawerFontSizeSelect", "12"], ["inspectorFontSizeSelect", "11"]]) {
    test(`test_the_${selectId}_offers_11_to_18_pixels_and_starts_at_${defaultSize}`, async () => {
        await startAtDefaults();
        assert.equal(await executeExpression(`document.getElementById('${selectId}').closest('#viewOptionsMenuItems') !== null`), true);
        assert.deepEqual(await readList(`JSON.stringify([...document.getElementById('${selectId}').options].map((each) => each.value))`), ["11", "12", "13", "14", "15", "16", "17", "18"]);
        assert.equal(await executeExpression(`document.getElementById('${selectId}').value`), defaultSize);
    });

    test(`test_the_options_menu_stays_open_while_the_user_changes_the_${selectId}`, async () => {
        await startAtDefaults();
        await dispatchClickWithMouse("#viewOptionsBtn");
        await chooseFontSize(selectId!, 15);
        assert.equal(await executeExpression(`document.getElementById('${selectId}').value`), "15");
        assert.equal(await executeExpression("document.getElementById('viewOptionsMenu').open"), true);
    });
}

test("test_the_drawer_font_size_picker_changes_the_text_and_the_line_numbers", async () => {
    await startAtDefaults();
    await chooseFontSize("drawerFontSizeSelect", 16);
    assert.deepEqual(await readList(READ_DRAWER_SIZES), ["16px"]);
});

test("test_the_drawer_font_size_is_saved_in_the_file_and_stays_at_the_next_open", async () => {
    await startAtDefaults();
    await chooseFontSize("drawerFontSizeSelect", 16);
    await waitForTextInFile(EDITOR_FIXTURE_NAME, '"drawerFontSizePx":16');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${EDITOR_FIXTURE_NAME}')`);
    assert.deepEqual(await readList(READ_DRAWER_SIZES), ["16px"]);
    assert.equal(await executeExpression("document.getElementById('drawerFontSizeSelect').value"), "16");
});

for (const size of [11, 18]) {
    test(`test_each_line_number_stays_on_the_height_of_its_line_at_${size}_pixels`, async () => {
        await startAtDefaults();
        await chooseFontSize("drawerFontSizeSelect", size);
        assert.deepEqual(await readList(READ_DRAWER_SIZES), [`${size}px`]);
        await waitForExpression(`${READ_LINE_NUMBER_OFFSET} <= 1`);
    });
}

test("test_the_node_inspector_labels_and_fields_use_the_font_family_of_the_header_buttons", async () => {
    await startAtDefaults();
    await dispatchNodeClick("Q_Q1");
    // Read the font family of a header button.
    const headerFontFamily = await executeExpression<string>("getComputedStyle(document.getElementById('viewOptionsBtn')).fontFamily");
    // Each shown label and field of the inspector has that one font family.
    assert.deepEqual(await readList("JSON.stringify([...new Set([...document.querySelectorAll('#nodeInspector label, #nodeInspector span, #nodeInspector input, #nodeInspector textarea, #nodeInspector select, #nodeInspector #classPickerBtn')].filter((each) => each.checkVisibility()).map((each) => getComputedStyle(each).fontFamily))])"), [headerFontFamily]);
});

test("test_the_inspector_font_size_picker_changes_the_labels_and_fields", async () => {
    await startAtDefaults();
    await dispatchNodeClick("Q_Q1");
    await chooseFontSize("inspectorFontSizeSelect", 16);
    assert.deepEqual(await readList(READ_INSPECTOR_SIZES), ["16px"]);
});

test("test_the_inspector_font_size_is_saved_in_the_file_and_stays_at_the_next_open", async () => {
    await startAtDefaults();
    await chooseFontSize("inspectorFontSizeSelect", 16);
    await waitForTextInFile(EDITOR_FIXTURE_NAME, '"inspectorFontSizePx":16');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${EDITOR_FIXTURE_NAME}')`);
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(READ_INSPECTOR_SIZES), ["16px"]);
    assert.equal(await executeExpression("document.getElementById('inspectorFontSizeSelect').value"), "16");
});

test("test_the_inspector_cuts_no_text_at_18_pixels", async () => {
    await startAtDefaults();
    await chooseFontSize("inspectorFontSizeSelect", 18);
    await dispatchNodeClick("Q_Q1");
    assert.deepEqual(await readList(READ_INSPECTOR_SIZES), ["18px"]);
    const cut =await readList(`JSON.stringify((() => {
        const inspector = document.getElementById('nodeInspector');
        const box = inspector.getBoundingClientRect();
        const parts = [...inspector.querySelectorAll('label, span, input, textarea, select, button')].filter((each) => each.checkVisibility() && each.getBoundingClientRect().width > 1);
        const outside = parts.filter((each) => { const rect = each.getBoundingClientRect(); return rect.right > box.right + 1 || rect.bottom > Math.min(box.bottom, innerHeight) + 1; });
        const tooLow = parts.filter((each) => (each.tagName === 'TEXTAREA' || each.type === 'text' || each.tagName === 'SELECT') && each.scrollHeight > each.clientHeight + 1);
        return [...outside, ...tooLow].map((each) => each.id || each.tagName + ' ' + each.textContent.trim().slice(0, 30));
    })())`);
    assert.deepEqual(cut, []);
});
