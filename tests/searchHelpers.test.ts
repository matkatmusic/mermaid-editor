import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browserHarness.ts";
import { openEditorDrawer } from "./editorHelpers.ts";
import { isNodeInMainView, searchState, resetSearchTestState, setSearchQuery } from "./searchHelpers.ts";

async function assertResetSearchTestStateLeavesTheSearchFieldEmptyAndNothingSelected(): Promise<void> {
    // Step: load the search fixture and empty the search field.
    await resetSearchTestState();
    // Step: the field is empty and the counter is hidden.
    const controls = await searchState();
    assert.equal(controls.value, '');
    assert.equal(controls.counterHidden, true);
}

async function assertTypeSearchPutsTheQueryInTheSearchField(): Promise<void> {
    await resetSearchTestState();
    // Step: type a query that matches the text of Q_FIRST and Q_SECOND.
    await setSearchQuery('DECISION');
    // Step: searchState reports the query and the first hit.
    const controls = await searchState();
    assert.equal(controls.value, 'DECISION');
    assert.equal(controls.selected, 'Q_FIRST');
}

async function assertNodeIsInMainViewIsTrueForTheNodeASearchSelected(): Promise<void> {
    await resetSearchTestState();
    // Step: a search selects Q_FIRST and scrolls the pane to it.
    await setSearchQuery('DECISION');
    // Step: the helper sees Q_FIRST inside the pane.
    assert.equal(await isNodeInMainView('Q_FIRST'), true);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_resetSearchTestState_leaves_the_search_field_empty_and_nothing_selected', assertResetSearchTestStateLeavesTheSearchFieldEmptyAndNothingSelected);
    test('test_typeSearch_puts_the_query_in_the_search_field', assertTypeSearchPutsTheQueryInTheSearchField);
    test('test_nodeIsInMainView_is_true_for_the_node_a_search_selected', assertNodeIsInMainViewIsTrueForTheNodeASearchSelected);
}

if (import.meta.main) {
    main();
}
