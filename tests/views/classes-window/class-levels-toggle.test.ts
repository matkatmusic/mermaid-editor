import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { dispatchNodeClick, openEditorDrawer } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const LEVEL_LINE = '  %% ==props==: {"blockId":"B_PINK_THREE","level":3}';
const PINK_LINE = '  classDef pink fill:#f8c8c8,stroke:#c62828';
const BLUE_LINE = '  classDef blue fill:#c8c8f8,stroke:#2828c6';
const OFF_PINK_LINE = `${PINK_LINE},levels:off`;
const PICKED_OFF_PINK_LINE = `${PINK_LINE},level1:#ffffff,level5:#000000,levels:off`;

function buildBody(pinkLine: string) {
    return [
        'flowchart TD',
        LEVEL_LINE,
        '  B_PINK_THREE["three"]',
        '  B_PINK_NONE["none"]',
        '  %% ==props==: {"blockId":"B_BLUE_THREE","level":3}',
        '  B_BLUE_THREE["three"]',
        '  B_PINK_THREE --> B_PINK_NONE',
        '  B_PINK_NONE --> B_BLUE_THREE',
        pinkLine,
        BLUE_LINE,
        '  class B_PINK_THREE,B_PINK_NONE pink',
        '  class B_BLUE_THREE blue',
    ].join('\n');
}

async function openDiagram(pinkLine: string) {
    await executeExpression("window.confirm = () => true");
    await executeExpression("window.pageErrorTexts = []; window.addEventListener('error', (event) => window.pageErrorTexts.push(event.message)); window.addEventListener('unhandledrejection', (event) => window.pageErrorTexts.push(String(event.reason)))");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: buildBody(pinkLine) });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    // The load selects the first starting block, and a selected block has a thick border.
    await executeExpression('selectEditorNode(null)');
}

async function openClassesWindow(pinkLine: string) {
    await openDiagram(pinkLine);
    await executeExpression("document.getElementById('classesDialog').close(); document.getElementById('classesMenuBtn').click()");
}

function flipToggle(className: string) {
    return executeExpression(`(() => { document.querySelector('#classesList [data-class-name="${className}"] .classes-levels input').click(); return window.editorActionPromise; })()`);
}

function readToggle(className: string) {
    return executeExpression<boolean>(`document.querySelector('#classesList [data-class-name="${className}"] .classes-levels input').checked`);
}

function readPickerVisibility(className: string) {
    return executeExpression<string[]>(`['classes-level1', 'classes-level5'].map((picker) => getComputedStyle(document.querySelector('#classesList [data-class-name="${className}"] .' + picker)).visibility)`);
}

function readPinkLine() {
    return executeExpression<string>("codeBox.value.split('\\n').find((line) => line.includes('classDef pink'))");
}

async function readSavedLines() {
    await waitForExpression('pendingSaveCount === 0');
    const reply = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`);
    return (await reply.text()).split('\n');
}

function readLook(id: string) {
    return executeExpression<{ fill: string; strokeWidth: number; textColor: string; badgeText: string | null }>(`(() => {
        const node = document.querySelector('#diagram [id*="flowchart-${id}-"]');
        const shape = node.querySelector('rect');
        const label = node.querySelector('.nodeLabel p') ?? node.querySelector('.nodeLabel');
        return {
            fill: getComputedStyle(shape).fill,
            strokeWidth: parseFloat(getComputedStyle(shape).strokeWidth),
            textColor: getComputedStyle(label).color,
            badgeText: node.querySelector('.level-badge')?.textContent ?? null,
        };
    })()`);
}

async function selectBlock(id: string) {
    await dispatchNodeClick(id);
    await executeExpression('window.editorActionPromise');
}

function readLevelList() {
    return executeExpression<{ disabled: boolean; value: string }>("(() => { const list = document.getElementById('nodeLevelSelect'); return { disabled: list.disabled, value: list.value }; })()");
}

test('test_the_levels_toggle_starts_on_for_a_class_line_that_says_nothing', async () => {
    await openClassesWindow(PINK_LINE);
    assert.equal(await readToggle('pink'), true);
    assert.deepEqual(await readPickerVisibility('pink'), ['visible', 'visible']);
});

test('test_the_levels_toggle_has_a_name_for_a_screen_reader', async () => {
    await openClassesWindow(PINK_LINE);
    assert.equal(await executeExpression("document.querySelector('#classesList .classes-levels input').getAttribute('aria-label')"), 'Levels');
});

test('test_toggle_off_hides_only_the_two_pickers_of_its_row', async () => {
    await openClassesWindow(PINK_LINE);
    await flipToggle('pink');
    assert.equal(await readToggle('pink'), false);
    assert.deepEqual(await readPickerVisibility('pink'), ['hidden', 'hidden']);
    assert.deepEqual(await readPickerVisibility('blue'), ['visible', 'visible']);
});

test('test_toggle_off_writes_the_key_and_toggle_on_removes_it', async () => {
    await openClassesWindow(PINK_LINE);
    await flipToggle('pink');
    assert.equal(await readPinkLine(), OFF_PINK_LINE);
    await flipToggle('pink');
    assert.equal(await readPinkLine(), PINK_LINE);
});

test('test_a_hand_written_levels_off_line_survives_a_load_a_fill_change_and_a_save', async () => {
    await openClassesWindow(PICKED_OFF_PINK_LINE);
    await executeExpression(`(() => { const input = document.querySelector('#classesList [data-class-name="pink"] .classes-fill'); input.value = '#ffeedd'; input.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()`);
    assert.ok((await readSavedLines()).includes(PICKED_OFF_PINK_LINE.replace('#f8c8c8', '#ffeedd')));
});

test('test_an_off_block_has_the_class_fill_a_thin_border_and_no_badge', async () => {
    await openDiagram(OFF_PINK_LINE);
    const levelBlock = await readLook('B_PINK_THREE');
    assert.deepEqual(levelBlock, await readLook('B_PINK_NONE'));
    assert.equal(levelBlock.fill, 'rgb(248, 200, 200)');
    assert.equal(levelBlock.strokeWidth, 1);
    assert.equal(levelBlock.badgeText, null);
});

test('test_each_block_of_an_off_class_has_the_picked_level_5_fill_with_readable_text', async () => {
    await openDiagram(PICKED_OFF_PINK_LINE);
    for (const id of ['B_PINK_THREE', 'B_PINK_NONE']) {
        const look = await readLook(id);
        assert.equal(look.fill, 'rgb(0, 0, 0)');
        assert.equal(look.textColor, 'rgb(255, 255, 255)');
        assert.equal(look.strokeWidth, 1);
        assert.equal(look.badgeText, null);
    }
});

test('test_an_off_class_leaves_the_marks_of_an_on_class', async () => {
    await openDiagram(OFF_PINK_LINE);
    assert.equal((await readLook('B_BLUE_THREE')).badgeText, '⇧3');
});

test('test_toggle_off_keeps_the_saved_level_of_a_block', async () => {
    await openClassesWindow(PINK_LINE);
    await flipToggle('pink');
    const lines = await readSavedLines();
    assert.ok(lines.includes(OFF_PINK_LINE));
    assert.ok(lines.includes(LEVEL_LINE));
});

test('test_toggle_on_brings_the_level_marks_back', async () => {
    await openClassesWindow(OFF_PINK_LINE);
    await flipToggle('pink');
    await waitForExpression("!!document.querySelector('#diagram [id*=\"flowchart-B_PINK_THREE-\"] .level-badge')");
    assert.equal((await readLook('B_PINK_THREE')).strokeWidth, 4);
});

test('test_the_levels_toggle_puts_no_unknown_style_on_a_drawn_block', async () => {
    await openDiagram(OFF_PINK_LINE);
    assert.equal(await executeExpression("[...document.querySelectorAll('#diagram style')].some((style) => /levels/.test(style.textContent))"), false);
    assert.doesNotMatch(await executeExpression<string>("document.querySelector('#diagram [id*=\"flowchart-B_PINK_NONE-\"] rect').getAttribute('style')"), /levels/);
    assert.deepEqual(await executeExpression('window.pageErrorTexts'), []);
});

test('test_the_level_list_is_disabled_for_a_block_of_an_off_class_and_shows_the_saved_level', async () => {
    await openDiagram(OFF_PINK_LINE);
    await selectBlock('B_PINK_THREE');
    assert.deepEqual(await readLevelList(), { disabled: true, value: '3' });
});

test('test_the_level_list_and_pickers_follow_the_toggle_while_a_block_is_selected', async () => {
    await openDiagram(PINK_LINE);
    await selectBlock('B_PINK_THREE');
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await flipToggle('pink');
    assert.deepEqual(await readLevelList(), { disabled: true, value: '3' });
    await flipToggle('pink');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
    assert.deepEqual(await readPickerVisibility('pink'), ['visible', 'visible']);
});

test('test_the_level_list_is_enabled_for_a_block_of_an_on_class', async () => {
    await openDiagram(OFF_PINK_LINE);
    await selectBlock('B_PINK_THREE');
    await selectBlock('B_BLUE_THREE');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
});
