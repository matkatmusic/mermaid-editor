import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function getTwoAppleBlocksSource() {
    return [
        "flowchart TD",
        '  B_ONE["Apple one"]',
        '  B_TWO["Apple two"]',
        "  B_ONE --> B_TWO",
        "",
    ].join("\n");
}

async function setSearchText(text: string) {
    await executeExpression(`searchInput.value = ${JSON.stringify(text)}; searchInput.dispatchEvent(new Event('input'))`);
}

async function readSearchCounter() {
    return executeExpression<string>("document.getElementById('searchCounter').textContent");
}

async function assertSearchInputCountsTheMatchesAndStartsAtTheFirst() {
    // Scenario: typing a word in the search box shows how many times it is in the source.
    await resetEditorFixture();
    await setEditorSource(getTwoAppleBlocksSource());
    await waitForRender();
    await setSearchText("Apple");
    assert.equal(await readSearchCounter(), "1 / 2");
}

async function assertSearchNextButtonMovesToTheSecondMatch() {
    // Scenario: a click on the next button moves the counter to the second match.
    await resetEditorFixture();
    await setEditorSource(getTwoAppleBlocksSource());
    await waitForRender();
    await setSearchText("Apple");
    await executeExpression("document.getElementById('searchNextBtn').click()");
    assert.equal(await readSearchCounter(), "2 / 2");
}

async function assertSearchClearButtonEmptiesTheSearchBox() {
    // Scenario: a click on the clear button empties the search box and hides the counter.
    await resetEditorFixture();
    await setEditorSource(getTwoAppleBlocksSource());
    await waitForRender();
    await setSearchText("Apple");
    await executeExpression("document.getElementById('searchClearBtn').click()");
    assert.equal(await executeExpression("searchInput.value"), "");
    assert.equal(await executeExpression("document.getElementById('searchCounter').hidden"), true);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_search_input_counts_the_matches_and_starts_at_the_first", assertSearchInputCountsTheMatchesAndStartsAtTheFirst);
    test("test_search_next_button_moves_to_the_second_match", assertSearchNextButtonMovesToTheSecondMatch);
    test("test_search_clear_button_empties_the_search_box", assertSearchClearButtonEmptiesTheSearchBox);
}

if (import.meta.main) {
    main();
}
