import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { waitForExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { dispatchMouseClickAndWaitForRender, dispatchClickWithMouse } from '../../filtered-route-view-helpers.ts';
import { countShownBoxes, listPrintedIds, openDiagramFile, readCopiedTexts } from './filtered-route-view-copy-helpers.ts';

async function assertCopyCommandButtonsAreHiddenWithNoView() {
    await openDiagramFile();
    assert.equal(await countShownBoxes('copyPathCommandBtn'), 0);
    assert.equal(await countShownBoxes('copyDownstreamCommandBtn'), 0);
}

async function assertOnePathCopyButtonCopiesTheCommandForTheShownPath() {
    const file = await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchClickWithMouse('#copyPathCommandBtn');
    await waitForExpression('window.copied.length > 0');
    assert.deepEqual(await readCopiedTexts(), [`bun mermaid-editor/source/command-line/print-path.ts "${file}" --path 0x01`]);
}

async function assertCopiedOnePathCommandPrintsTheShownPathToItsLastChoice() {
    await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchClickWithMouse('#copyPathCommandBtn');
    await waitForExpression('window.copied.length > 0');
    const [command] = await readCopiedTexts();
    assert.deepEqual(listPrintedIds(command), ['B_START', 'Q_ASK', 'Q_CHOICE_ASK_NO']);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_copy_command_buttons_are_hidden_with_no_view', assertCopyCommandButtonsAreHiddenWithNoView);
    test('test_one_path_copy_button_copies_the_command_for_the_shown_path', assertOnePathCopyButtonCopiesTheCommandForTheShownPath);
    test('test_copied_one_path_command_prints_the_shown_path_to_its_last_choice', assertCopiedOnePathCommandPrintsTheShownPathToItsLastChoice);
}

if (import.meta.main) {
    main();
}
