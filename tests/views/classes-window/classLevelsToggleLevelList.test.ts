import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import {
    getPinkLine, getOffPinkLine,
    openDiagram, toggleClassLevelsCheckbox, readPickerVisibility, selectBlock, readLevelList,
} from "./classLevelsToggleHelpers.ts";

async function assertLevelListIsDisabledForBlockOfOffClass() {
    await openDiagram(getOffPinkLine());
    await selectBlock('B_PINK_THREE');
    assert.deepEqual(await readLevelList(), { disabled: true, value: '3' });
}

async function assertLevelListAndPickersFollowToggleWhileBlockIsSelected() {
    await openDiagram(getPinkLine());
    await selectBlock('B_PINK_THREE');
    await executeExpression("document.getElementById('classesMenuBtn').click()");
    await toggleClassLevelsCheckbox('pink');
    assert.deepEqual(await readLevelList(), { disabled: true, value: '3' });
    await toggleClassLevelsCheckbox('pink');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
    assert.deepEqual(await readPickerVisibility('pink'), ['visible', 'visible']);
}

async function assertLevelListIsEnabledForBlockOfOnClass() {
    await openDiagram(getOffPinkLine());
    await selectBlock('B_PINK_THREE');
    await selectBlock('B_BLUE_THREE');
    assert.deepEqual(await readLevelList(), { disabled: false, value: '3' });
}

function registerLevelListTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_the_level_list_is_disabled_for_a_block_of_an_off_class_and_shows_the_saved_level', assertLevelListIsDisabledForBlockOfOffClass);
    test('test_the_level_list_and_pickers_follow_the_toggle_while_a_block_is_selected', assertLevelListAndPickersFollowToggleWhileBlockIsSelected);
    test('test_the_level_list_is_enabled_for_a_block_of_an_on_class', assertLevelListIsEnabledForBlockOfOnClass);
}

describe("class levels toggle level list", registerLevelListTests);
