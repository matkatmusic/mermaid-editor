import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getPinkLine, getOffPinkLine, openDiagram, openClassesWindow, toggleClassLevelsCheckbox, readToggle, readPinkLine, readLevelList, selectBlock } from "./classLevelsToggleHelpers.ts";

async function assertOpenClassesWindowLoadsTheGivenPinkLineIntoTheCodeBox() {
    // Step: open the window with the pink line, then read the pink line from the code box.
    await openClassesWindow(getOffPinkLine());
    assert.equal(await readPinkLine(), getOffPinkLine());
}

async function assertFlipToggleTurnsTheToggleOfTheClassOff() {
    // Step: open the window with the on pink line, flip the toggle, then read the toggle.
    await openClassesWindow(getPinkLine());
    await toggleClassLevelsCheckbox('pink');
    assert.equal(await readToggle('pink'), false);
}

async function assertSelectBlockShowsTheLevelOfTheBlockInTheLevelList() {
    // Step: open the diagram, select the block with level 3, then read the level list.
    await openDiagram(getPinkLine());
    await selectBlock('B_PINK_THREE');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_open_classes_window_loads_the_given_pink_line_into_the_code_box', assertOpenClassesWindowLoadsTheGivenPinkLineIntoTheCodeBox);
    test('test_flip_toggle_turns_the_toggle_of_the_class_off', assertFlipToggleTurnsTheToggleOfTheClassOff);
    test('test_select_block_shows_the_level_of_the_block_in_the_level_list', assertSelectBlockShowsTheLevelOfTheBlockInTheLevelList);
}

if (import.meta.main) {
    main();
}
