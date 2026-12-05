import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../browser-harness.ts';
import { executeExpression, waitForExpression } from '../../cdp.ts';
import { openEditorDrawer } from '../../editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView } from '../../filtered-route-view-helpers.ts';
import { dispatchClickWithMouse, readShownNodeIds } from '../../filtered-route-view-helpers.ts';
import { dispatchFilterClick, listPrintedIds, openDiagramFile, readCopiedTexts } from './filtered-route-view-copy-helpers.ts';

async function assertDownstreamCopyButtonCopiesTheCommandForTheClickedRoute() {
    const file = await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchFilterClick('B_NO');
    // The block click copies the block ID; this test reads only what the button copies.
    await executeExpression('window.copied = []');
    await dispatchClickWithMouse('#copyDownstreamCommandBtn');
    await waitForExpression('window.copied.length > 0');
    assert.deepEqual(await readCopiedTexts(), [`bun mermaid-editor/source/command-line/print-path.ts "${file}" --path 0x01 --to B_NO --includeAfter`]);
}

async function assertCopiedDownstreamCommandPrintsTheBlocksOnScreen() {
    await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
    await dispatchFilterClick('Q_ASK');
    await dispatchFilterClick('B_NO');
    const shownIds = await readShownNodeIds();
    // The block clicks copy the block IDs; this test reads only what the button copies.
    await executeExpression('window.copied = []');
    await dispatchClickWithMouse('#copyDownstreamCommandBtn');
    await waitForExpression('window.copied.length > 0');
    const [command] = await readCopiedTexts();
    assert.deepEqual(listPrintedIds(command), shownIds);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_downstream_copy_button_copies_the_command_for_the_clicked_route', assertDownstreamCopyButtonCopiesTheCommandForTheClickedRoute);
    test('test_copied_downstream_command_prints_the_blocks_on_screen', assertCopiedDownstreamCommandPrintsTheBlocksOnScreen);
}

if (import.meta.main) {
    main();
}
