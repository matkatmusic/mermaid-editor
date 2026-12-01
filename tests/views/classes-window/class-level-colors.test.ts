import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";

registerBrowserHooks(import.meta.url);

const PLAIN_CLASS_LINE = '  classDef forwards fill:#c8f7c5,stroke:#6da26f';
const PICKED_CLASS_LINE = '  classDef forwards fill:#c8f7c5,stroke:#6da26f,level1:#000000,level5:#ffffff';

function buildBody(classLine: string) {
    return [
        'flowchart TD',
        '  B_NONE["none"]',
        '  %% ==props==: {"blockId":"B_ONE","level":1}',
        '  B_ONE["one"]',
        '  %% ==props==: {"blockId":"B_THREE","level":3}',
        '  B_THREE["three"]',
        '  %% ==props==: {"blockId":"B_FIVE","level":5}',
        '  B_FIVE["five"]',
        '  B_NONE --> B_ONE',
        '  B_ONE --> B_THREE',
        '  B_THREE --> B_FIVE',
        classLine,
        '  class B_NONE,B_ONE,B_THREE,B_FIVE forwards',
    ].join('\n');
}

async function openClassesWindow(classLine: string) {
    await executeExpression("window.confirm = () => true");
    await executeExpression("window.pageErrorTexts = []; window.addEventListener('error', (event) => window.pageErrorTexts.push(event.message)); window.addEventListener('unhandledrejection', (event) => window.pageErrorTexts.push(String(event.reason)))");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: buildBody(classLine) });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    // The load selects the first starting block, and a selected block has the selection border.
    await executeExpression('selectEditorNode(null)');
    await executeExpression("document.getElementById('classesDialog').close(); document.getElementById('classesMenuBtn').click()");
}

function pickColor(inputClass: string, color: string) {
    return executeExpression(`(() => { const input = document.querySelector('#classesList .${inputClass}'); input.value = '${color}'; input.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()`);
}

function readPicker(inputClass: string) {
    return executeExpression<string>(`document.querySelector('#classesList .${inputClass}').value`);
}

function readClassLine() {
    return executeExpression<string>("codeBox.value.split('\\n').find((line) => line.includes('classDef forwards'))");
}

function readShape(id: string) {
    return executeExpression<{ fill: string; stroke: string; style: string }>(`(() => {
        const shape = document.querySelector('#diagram [id*="flowchart-${id}-"] rect');
        return { fill: getComputedStyle(shape).fill, stroke: getComputedStyle(shape).stroke, style: shape.getAttribute('style') };
    })()`);
}

// test('test_classes_window_row_shows_level_1_and_level_5_pickers', async () => {
//     await openClassesWindow(PLAIN_CLASS_LINE);
//     const labels = await executeExpression("[...document.querySelectorAll('#classesList .classes-level')].map((label) => label.textContent.trim())");
//     assert.deepEqual(labels, ['Level 1', 'Level 5']);
// });

test('test_classes_window_shows_one_header_row_with_level_1_and_level_5', async () => {
    await openClassesWindow(`${PLAIN_CLASS_LINE}\n  classDef backwards fill:#f7c8c8,stroke:#a26f6f`);
    const headers = await executeExpression("[...document.querySelectorAll('#classesList .classes-header')].map((header) => [...header.children].map((cell) => cell.textContent))");
    // assert.deepEqual(headers, [['', '', 'Level 1', 'Level 5']]);
    assert.deepEqual(headers, [['fill', 'stroke', 'Levels', 'Level 1', 'Level 5']]);
});

test('test_a_class_row_shows_no_level_text', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.doesNotMatch(await executeExpression<string>("document.querySelector('#classesList .classes-row').textContent"), /Level/);
});

test('test_each_level_picker_has_a_name_for_a_screen_reader', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    const names = await executeExpression("[...document.querySelectorAll('#classesList .classes-level1, #classesList .classes-level5')].map((input) => input.getAttribute('aria-label'))");
    assert.deepEqual(names, ['Level 1', 'Level 5']);
});

// test('test_each_level_header_stands_above_its_picker_column', async () => {
test('test_each_header_stands_above_its_column', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    const offsets = await executeExpression<number[]>(`(() => {
        const center = (element) => element.getBoundingClientRect().x + element.getBoundingClientRect().width / 2;
        const cells = [...document.querySelector('#classesList .classes-header').children];
        const columns = ['classes-fill', 'classes-stroke', 'classes-levels', 'classes-level1', 'classes-level5'];
        return columns.map((column, place) => center(cells[place]) - center(document.querySelector('#classesList .' + column)));
    })()`);
    assert.ok(offsets.every((offset) => Math.abs(offset) < 1), String(offsets));
});

test('test_level_pickers_start_with_the_default_colors', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await readPicker('classes-level1'), '#677a66');
    assert.equal(await readPicker('classes-level5'), '#c8f7c5');
});

test('test_picking_a_level_1_color_writes_only_that_value_to_the_class_line', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await pickColor('classes-level1', '#000000');
    assert.equal(await readClassLine(), `${PLAIN_CLASS_LINE},level1:#000000`);
});

test('test_picking_a_level_5_color_writes_that_value_to_the_class_line', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await pickColor('classes-level5', '#ffffff');
    assert.equal(await readClassLine(), `${PLAIN_CLASS_LINE},level5:#ffffff`);
});

test('test_block_fill_is_an_even_mix_of_the_two_level_colors', async () => {
    await openClassesWindow(PICKED_CLASS_LINE);
    assert.equal((await readShape('B_ONE')).fill, 'rgb(0, 0, 0)');
    assert.equal((await readShape('B_THREE')).fill, 'rgb(128, 128, 128)');
    assert.equal((await readShape('B_FIVE')).fill, 'rgb(255, 255, 255)');
});

test('test_a_block_with_no_level_keeps_the_class_color', async () => {
    await openClassesWindow(PICKED_CLASS_LINE);
    assert.equal((await readShape('B_NONE')).fill, 'rgb(200, 247, 197)');
});

test('test_default_level_colors_follow_a_later_fill_change', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    await pickColor('classes-fill', '#0000ff');
    assert.equal(await readPicker('classes-level1'), '#17177d');
    assert.equal(await readPicker('classes-level5'), '#0000ff');
    assert.equal((await readShape('B_ONE')).fill, 'rgb(23, 23, 125)');
    assert.equal((await readShape('B_FIVE')).fill, 'rgb(0, 0, 255)');
});

test('test_mermaid_draws_fill_and_stroke_of_a_class_line_with_level_colors', async () => {
    await openClassesWindow(PICKED_CLASS_LINE);
    const shape = await readShape('B_NONE');
    assert.equal(shape.fill, 'rgb(200, 247, 197)');
    assert.equal(shape.stroke, 'rgb(109, 162, 111)');
});

test('test_level_colors_put_no_unknown_style_on_a_drawn_block', async () => {
    await openClassesWindow(PICKED_CLASS_LINE);
    for (const id of ['B_NONE', 'B_ONE'])
        assert.doesNotMatch((await readShape(id)).style, /level/);
    assert.equal(await executeExpression("[...document.querySelectorAll('#diagram style')].some((style) => /level[15]/.test(style.textContent))"), false);
    assert.deepEqual(await executeExpression('window.pageErrorTexts'), []);
    assert.equal(await executeExpression("document.getElementById('errorLog').textContent"), '');
});

test('test_hand_written_level_colors_survive_a_load_a_fill_change_and_a_save', async () => {
    await openClassesWindow(PICKED_CLASS_LINE);
    await pickColor('classes-fill', '#ffeedd');
    await waitForExpression('pendingSaveCount === 0');
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`)).text();
    assert.ok(saved.split('\n').includes(PICKED_CLASS_LINE.replace('#c8f7c5', '#ffeedd')), saved);
});

test('test_the_new_class_dialog_has_no_level_pickers', async () => {
    await openClassesWindow(PLAIN_CLASS_LINE);
    assert.equal(await executeExpression("document.querySelectorAll('#classEditorDialog input[type=\"color\"]').length"), 2);
});
