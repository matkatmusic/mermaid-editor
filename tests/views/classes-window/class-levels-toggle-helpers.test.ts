import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { PINK_LINE, OFF_PINK_LINE, openDiagram, openClassesWindow, toggleClassLevelsCheckbox, readToggle, readPinkLine, readLevelList, selectBlock } from "./class-levels-toggle-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_open_classes_window_loads_the_given_pink_line_into_the_code_box', async () => {
    // Step: open the window with the pink line, then read the pink line from the code box.
    await openClassesWindow(OFF_PINK_LINE);
    assert.equal(await readPinkLine(), OFF_PINK_LINE);
});

test('test_flip_toggle_turns_the_toggle_of_the_class_off', async () => {
    // Step: open the window with the on pink line, flip the toggle, then read the toggle.
    await openClassesWindow(PINK_LINE);
    await toggleClassLevelsCheckbox('pink');
    assert.equal(await readToggle('pink'), false);
});

test('test_select_block_shows_the_level_of_the_block_in_the_level_list', async () => {
    // Step: open the diagram, select the block with level 3, then read the level list.
    await openDiagram(PINK_LINE);
    await selectBlock('B_PINK_THREE');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
});
