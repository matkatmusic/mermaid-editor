import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { isNodeInMainView, searchState, resetSearchTestState, setSearchQuery } from "../../search-helpers.ts";

async function assertSearchFieldSitsInTheMenuBarNextToTheFileMenu() {
    // Step: the page is loaded and the search field is inside the header menu bar.
    assert.equal(await executeExpression("!!document.querySelector('#header #searchInput')"), true);
    // Step: the search controls come right after the File menu that holds New.
    assert.equal(await executeExpression("document.getElementById('searchControls').previousElementSibling.id"), 'fileMenu');
    // Step: with no text, the clear button, the cycle buttons, and the counter are hidden.
    await resetSearchTestState();
    const controls = await searchState();
    assert.equal(controls.clearHidden, true);
    assert.equal(controls.previousHidden, true);
    assert.equal(controls.nextHidden, true);
    assert.equal(controls.counterHidden, true);
}

async function assertSearchByNodeTextIsCaseInsensitiveAndSelectsTheFirstHit() {
    await resetSearchTestState();
    // Step: "DECISION" matches the text of Q_FIRST and Q_SECOND, and no node name.
    await setSearchQuery('DECISION');
    const controls = await searchState();
    // Step: the first hit in source order is selected and the selected item widget shows.
    assert.equal(controls.selected, 'Q_FIRST');
    assert.equal(controls.inspectorHidden, false);
    assert.equal(controls.counter, '1 / 2');
    // Step: the view jumps so the hit is inside the main view.
    assert.equal(await isNodeInMainView('Q_FIRST'), true);
}

async function assertSearchByNodeNameSelectsAndJumpsToTheNode() {
    await resetSearchTestState();
    // Step: "q_second" appears four times in the source (its definition and three edge lines).
    await setSearchQuery('q_second');
    const controls = await searchState();
    // Step: the first hit is selected, the selected item widget shows, and the hit is inside the main view.
    assert.equal(controls.selected, 'Q_SECOND');
    assert.equal(controls.inspectorHidden, false);
    assert.equal(controls.counter, '1 / 4');
    assert.equal(await isNodeInMainView('Q_SECOND'), true);
}

function executeTwoFastKeypresses() {
    return executeExpression(`(() => { const input = document.getElementById('searchInput'); input.value = 'st'; input.dispatchEvent(new Event('input', { bubbles: true })); input.value = 'se'; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
}

async function assertEachSearchKeypressRerunsTheSearchAndJumpsToTheNewFirstHit() {
    await resetSearchTestState();
    // Step: "s" selects its first hit, B_START.
    await setSearchQuery('s');
    assert.equal((await searchState()).selected, 'B_START');
    // Step: the next keypress "se" reruns the search and selects Q_SECOND.
    await setSearchQuery('se');
    const afterSecondKey = await searchState();
    assert.equal(afterSecondKey.selected, 'Q_SECOND');
    assert.equal(afterSecondKey.counter, '1 / 9');
    // Step: deleting a character reruns the search and goes back to B_START.
    await setSearchQuery('s');
    assert.equal((await searchState()).selected, 'B_START');
    // Step: two fast keypresses end on the hit of the last keypress, not on a stale earlier hit.
    // await executeExpression(`(() => { const input = document.getElementById('searchInput'); input.value = 'st'; input.dispatchEvent(new Event('input', { bubbles: true })); input.value = 'se'; input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // await waitMilliseconds(600);
    await executeAndWaitForRender(executeTwoFastKeypresses);
    assert.equal((await searchState()).selected, 'Q_SECOND');
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_search_field_sits_in_the_menu_bar_next_to_the_file_menu', assertSearchFieldSitsInTheMenuBarNextToTheFileMenu);
    test('test_search_by_node_text_is_case_insensitive_and_selects_the_first_hit', assertSearchByNodeTextIsCaseInsensitiveAndSelectsTheFirstHit);
    test('test_search_by_node_name_selects_and_jumps_to_the_node', assertSearchByNodeNameSelectsAndJumpsToTheNode);
    test('test_each_search_keypress_reruns_the_search_and_jumps_to_the_new_first_hit', assertEachSearchKeypressRerunsTheSearchAndJumpsToTheNewFirstHit);
}

if (import.meta.main) {
    main();
}
