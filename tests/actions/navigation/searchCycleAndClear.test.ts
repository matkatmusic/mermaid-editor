import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";
import { isNodeInMainView, searchState, resetSearchTestState, setSearchQuery } from "../../search-helpers.ts";

async function assertOneHitKeepsTheCycleButtonsHidden() {
    // Step: one hit keeps the cycle buttons hidden.
    await setSearchQuery('second decision');
    const oneHit = await searchState();
    assert.equal(oneHit.selected, 'Q_SECOND');
    assert.equal(oneHit.previousHidden, true);
    assert.equal(oneHit.nextHidden, true);
    assert.equal(oneHit.counter, '1 / 1');
}

async function assertTwoHitsShowTheCycleButtons() {
    // Step: two hits show the cycle buttons.
    await setSearchQuery('decision');
    const twoHits = await searchState();
    assert.equal(twoHits.previousHidden, false);
    assert.equal(twoHits.nextHidden, false);
    assert.equal(twoHits.selected, 'Q_FIRST');
}

function executeSearchNextButtonClick() {
    return executeExpression("document.getElementById('searchNextBtn').click()");
}

async function assertNextStepsToTheSecondHitAndKeepsTheSelectedItemWidgetOpen() {
    // Step: Next steps to the second hit and keeps the selected item widget open.
    // await executeExpression("document.getElementById('searchNextBtn').click()");
    // A second render started before the click's own render ends discards the click's centering.
    // await waitMilliseconds(500);
    // await waitForRender();
    await executeAndWaitForRender(executeSearchNextButtonClick);
    const second = await searchState();
    assert.equal(second.selected, 'Q_SECOND');
    assert.equal(second.counter, '2 / 2');
    assert.equal(second.inspectorHidden, false);
    assert.equal(await isNodeInMainView('Q_SECOND'), true);
}

async function assertNextAndPreviousWrapAround() {
    // Step: Next wraps from the last hit to the first hit.
    await executeSearchNextButtonClick();
    await waitForRender();
    assert.equal((await searchState()).selected, 'Q_FIRST');
    // Step: Previous wraps from the first hit to the last hit.
    await executeExpression("document.getElementById('searchPreviousBtn').click()");
    await waitForRender();
    const wrapped = await searchState();
    assert.equal(wrapped.selected, 'Q_SECOND');
    assert.equal(wrapped.counter, '2 / 2');
}

async function assertNoHitsHideTheCycleButtonsAndShowZeroOfZero() {
    // Step: no hits hide the cycle buttons and show 0 / 0.
    await setSearchQuery('zzz');
    const noHits = await searchState();
    assert.equal(noHits.previousHidden, true);
    assert.equal(noHits.nextHidden, true);
    assert.equal(noHits.counter, '0 / 0');
    assert.equal(noHits.counterHidden, false);
}

async function assertSearchCycleButtonsShowOnlyForTwoOrMoreHitsAndStepThroughThem() {
    await resetSearchTestState();
    await assertOneHitKeepsTheCycleButtonsHidden();
    await assertTwoHitsShowTheCycleButtons();
    await assertNextStepsToTheSecondHitAndKeepsTheSelectedItemWidgetOpen();
    await assertNextAndPreviousWrapAround();
    await assertNoHitsHideTheCycleButtonsAndShowZeroOfZero();
}

async function assertRemoveDeletesAQuestionWithNoEdgesAndTheSearchCountDropsByOne() {
    await resetSearchTestState();
    // Step: a question with no edges still has its definition line in the source.
    await setEditorSource(`${getSearchFixtureSource()}\n  Q_LONELY{"Lonely decision"}`);
    // Step: searching "decision" finds the three questions.
    await setSearchQuery('decision');
    assert.equal((await searchState()).counter, '1 / 3');
    // Step: select the question with no edges and click Remove.
    await selectEditorNode('Q_LONELY');
    // await executeExpression(`document.querySelector('#nodeInspectorActions button[data-action="remove"]').click(); window.editorActionPromise`);
    await triggerInspectorAction('remove');
    // await waitMilliseconds(500);
    // Step: the definition line is gone from the source and the diagram.
    assert.equal(await executeExpression("codeBox.value.includes('Q_LONELY')"), false);
    assert.equal(await executeExpression("!!document.querySelector('#diagram [id*=\"flowchart-Q_LONELY-\"]')"), false);
    // Step: the search results count went down by one.
    assert.equal((await searchState()).counter, '1 / 2');
}

async function assertSearchClearButtonShowsWithTextAndEmptiesTheField() {
    await resetSearchTestState();
    // Step: text in the field shows the clear button.
    await setSearchQuery('decision');
    assert.equal((await searchState()).clearHidden, false);
    // Step: clicking clear empties the field and hides the clear button, the cycle buttons, and the counter.
    await executeExpression("document.getElementById('searchClearBtn').click()");
    // await waitMilliseconds(100);
    const cleared = await searchState();
    assert.equal(cleared.value, '');
    assert.equal(cleared.clearHidden, true);
    assert.equal(cleared.previousHidden, true);
    assert.equal(cleared.nextHidden, true);
    assert.equal(cleared.counterHidden, true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_search_cycle_buttons_show_only_for_two_or_more_hits_and_step_through_them', assertSearchCycleButtonsShowOnlyForTwoOrMoreHitsAndStepThroughThem);
    test('test_remove_deletes_a_question_with_no_edges_and_the_search_count_drops_by_one', assertRemoveDeletesAQuestionWithNoEdgesAndTheSearchCountDropsByOne);
    test('test_search_clear_button_shows_with_text_and_empties_the_field', assertSearchClearButtonShowsWithTextAndEmptiesTheField);
}

if (import.meta.main) {
    main();
}
