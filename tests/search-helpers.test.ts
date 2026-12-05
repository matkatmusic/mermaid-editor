import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { openEditorDrawer } from "./editor-helpers.ts";
import { isNodeInMainView, searchState, resetSearchTestState, setSearchQuery } from "./search-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test('test_resetSearchTestState_leaves_the_search_field_empty_and_nothing_selected', async () => {
    // Step: load the search fixture and empty the search field.
    await resetSearchTestState();
    // Step: the field is empty and the counter is hidden.
    const controls = await searchState();
    assert.equal(controls.value, '');
    assert.equal(controls.counterHidden, true);
});

test('test_typeSearch_puts_the_query_in_the_search_field', async () => {
    await resetSearchTestState();
    // Step: type a query that matches the text of Q_FIRST and Q_SECOND.
    await setSearchQuery('DECISION');
    // Step: searchState reports the query and the first hit.
    const controls = await searchState();
    assert.equal(controls.value, 'DECISION');
    assert.equal(controls.selected, 'Q_FIRST');
});

test('test_nodeIsInMainView_is_true_for_the_node_a_search_selected', async () => {
    await resetSearchTestState();
    // Step: a search selects Q_FIRST and scrolls the pane to it.
    await setSearchQuery('DECISION');
    // Step: the helper sees Q_FIRST inside the pane.
    assert.equal(await isNodeInMainView('Q_FIRST'), true);
});
