import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerBrowserHooks } from '../../../tests/browser-harness.ts';
import { openEditorDrawer, setEditorSource } from '../../../tests/editor-helpers.ts';
import { getFilteredRouteViewSource } from '../../../tests/filtered-route-view-helpers.ts';
import { KeyName, dispatchKeyPress } from '../../../tests/real-input.ts';
import { dispatchMouseClickOnFilterNode, isSourceReadOnly, readJson, readSource, loadFullDiagramAndSelectDownstreamView } from '../../../tests/actions/navigation/filtered-route-view-downstream-helpers.ts';

async function test_closeViewWithRemovedBlock_drops_the_clicks_when_a_clicked_block_leaves_the_file() {
    // Scenario: the clicked block B_YES leaves the source, so the view closes and the source is editable again.
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('B_YES');
    const sourceLines = getFilteredRouteViewSource().split('\n');
    const linesWithoutClickedBlock: string[] = [];
    for (const line of sourceLines) {
        const isClickedBlockLine = line.includes('B_YES');
        if (!isClickedBlockLine)
            linesWithoutClickedBlock.push(line);
    }
    await setEditorSource(linesWithoutClickedBlock.join('\n'));
    assert.equal(await readJson('state.filteredRouteView'), null);
    assert.equal(await isSourceReadOnly(), false);
}

async function test_blockEditInFilteredRouteView_refuses_to_remove_a_decision() {
    // Scenario: in a view with a click, removing a decision leaves the source as it was.
    await loadFullDiagramAndSelectDownstreamView();
    await dispatchMouseClickOnFilterNode('Q_ASK');
    const sourceBefore = await readSource();
    await dispatchKeyPress(KeyName.Delete);
    assert.equal(await readSource(), sourceBefore);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_closeViewWithRemovedBlock_drops_the_clicks_when_a_clicked_block_leaves_the_file', test_closeViewWithRemovedBlock_drops_the_clicks_when_a_clicked_block_leaves_the_file);
    test('test_blockEditInFilteredRouteView_refuses_to_remove_a_decision', test_blockEditInFilteredRouteView_refuses_to_remove_a_decision);
}

if (import.meta.main) {
    main();
}
