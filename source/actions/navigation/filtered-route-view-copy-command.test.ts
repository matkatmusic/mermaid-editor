import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { waitForExpression } from '../../../tests/cdp.ts';
import { openEditorDrawer } from '../../../tests/editor-helpers.ts';
import { FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender, dispatchClickWithMouse } from '../../../tests/filtered-route-view-helpers.ts';
import { openDiagramFile, readCopiedTexts } from '../../../tests/actions/navigation/filteredRouteViewCopyHelpers.ts';

async function test_one_path_copy_button_copies_the_print_path_command(): Promise<void> {
    // Scenario: the one path copy button copies the command that prints the shown path.
    // Steps: a file is open and the one path view shows its second path.
    const file = await openDiagramFile();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    // the copy button is clicked.
    await dispatchClickWithMouse('#copyPathCommandBtn');
    await waitForExpression('window.copied.length > 0');
    // the clipboard holds the print-path command for that path.
    assert.deepEqual(await readCopiedTexts(), [`bun mermaid-editor/source/command-line/printPath.ts "${file}" --path 0x01`]);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_one_path_copy_button_copies_the_print_path_command', test_one_path_copy_button_copies_the_print_path_command);
}

if (import.meta.main) {
    main();
}
