import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";
import { dispatchNodeClick, openEditorDrawer } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const LEVEL_LINE = '  %% ==props==: {"blockId":"B_USER_SELECTS_TIME","level":1}';
const BODY = [
    'flowchart TD',
    LEVEL_LINE,
    '  B_USER_SELECTS_TIME["User selects a time"]',
    '  B_PLAIN["Plain"]',
    '  B_USER_SELECTS_TIME --> B_PLAIN',
].join('\n');

async function openAndSelect(blockId: string) {
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: BODY });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    await dispatchNodeClick(blockId);
    await executeExpression('window.editorActionPromise');
}

function chooseLevel(value: string) {
    return executeExpression(`(() => { const select = document.getElementById('nodeLevelSelect'); select.value = '${value}'; select.dispatchEvent(new Event('change', { bubbles: true })); return window.editorActionPromise; })()`);
}

function readShownLevel() {
    return executeExpression<string>("document.getElementById('nodeLevelSelect').value");
}

function readSourceLines() {
    return executeExpression<string[]>("codeBox.value.split('\\n')");
}

async function readSavedLines() {
    await waitForExpression('pendingSaveCount === 0');
    const reply = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`);
    return (await reply.text()).split('\n');
}

test('test_level_box_offers_none_and_1_to_5', async () => {
    await openAndSelect('B_PLAIN');
    const choices = await executeExpression("[...document.getElementById('nodeLevelSelect').options].map((option) => option.textContent)");
    assert.deepEqual(choices, ['none', '1', '2', '3', '4', '5']);
});

test('test_level_box_shows_the_saved_level_of_the_selected_block', async () => {
    await openAndSelect('B_USER_SELECTS_TIME');
    assert.equal(await readShownLevel(), '1');
});

test('test_level_box_shows_none_for_a_block_with_no_level', async () => {
    await openAndSelect('B_USER_SELECTS_TIME');
    await dispatchNodeClick('B_PLAIN');
    await executeExpression('window.editorActionPromise');
    assert.equal(await executeExpression("document.getElementById('nodeLevelSelect').selectedOptions[0].textContent"), 'none');
});

test('test_a_hand_written_level_line_is_unchanged_after_a_load_and_a_save', async () => {
    await openAndSelect('B_PLAIN');
    // The click saved the file: the saved view state names the clicked block.
    const lines = await readSavedLines();
    assert.ok(lines.some((line) => line.includes('"lastSelectedNodeId":"B_PLAIN"')));
    assert.ok(lines.includes(LEVEL_LINE));
});

test('test_choosing_a_level_writes_the_props_line_to_the_file', async () => {
    await openAndSelect('B_PLAIN');
    await chooseLevel('3');
    assert.ok((await readSavedLines()).includes('  %% ==props==: {"blockId":"B_PLAIN","level":3}'));
});

test('test_choosing_none_removes_the_level_property', async () => {
    await openAndSelect('B_USER_SELECTS_TIME');
    await chooseLevel('');
    const lines = await readSourceLines();
    assert.equal(lines.some((line) => line.includes('==props==')), false);
});

test('test_one_undo_takes_a_level_change_back', async () => {
    await openAndSelect('B_USER_SELECTS_TIME');
    await chooseLevel('5');
    assert.ok((await readSourceLines()).includes(LEVEL_LINE.replace('"level":1', '"level":5')));
    await executeExpression('window.applyEditorUndo(); window.editorActionPromise');
    assert.ok((await readSourceLines()).includes(LEVEL_LINE));
    // Undo clears the selection, as for every inspector field.
    await dispatchNodeClick('B_USER_SELECTS_TIME');
    await executeExpression('window.editorActionPromise');
    assert.equal(await readShownLevel(), '1');
});

test('test_level_box_is_in_the_row_of_the_class_box', async () => {
    await openAndSelect('B_PLAIN');
    const isSameRow = await executeExpression(`(() => {
        const classBox = document.getElementById('classPickerBtn').getBoundingClientRect();
        const levelBox = document.getElementById('nodeLevelSelect').getBoundingClientRect();
        return levelBox.top < classBox.bottom && classBox.top < levelBox.bottom;
    })()`);
    assert.equal(isSameRow, true);
});

test('test_level_box_is_locked_while_all_paths_are_written', async () => {
    await openAndSelect('B_PLAIN');
    const isLocked = await executeExpression("document.getElementById('exportAllPathsBtn').click(), !!document.getElementById('nodeLevelSelect').closest('[inert]')");
    assert.equal(isLocked, true);
    await waitForExpression("!document.getElementById('exportAllPathsBtn').disabled");
});
