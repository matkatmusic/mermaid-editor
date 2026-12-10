import { test, mock } from "bun:test";
import assert from "node:assert/strict";

class SearchControlsTestHarness {
    private static instance: Promise<SearchControlsTestHarness> | null = null;

    public readonly fakeSearchInput = { value: "" };
    public readonly fakeSearchClearButton = { hidden: false };
    public readonly fakeSearchCounter = { hidden: false, textContent: "" };
    public readonly fakeSearchPreviousButton = { hidden: false };
    public readonly fakeSearchNextButton = { hidden: false };
    public searchControls: typeof import("./searchControls.ts") | null = null;

    private constructor() {}

    public static getInstance(): Promise<SearchControlsTestHarness> {
        if (SearchControlsTestHarness.instance === null) {
            SearchControlsTestHarness.instance = SearchControlsTestHarness.createHarness();
        }
        return SearchControlsTestHarness.instance;
    }

    private static async createHarness(): Promise<SearchControlsTestHarness> {
        const harness = new SearchControlsTestHarness();
        function createFakeDomModule() {
            return {
                searchInput: harness.fakeSearchInput,
                searchClearBtn: harness.fakeSearchClearButton,
                searchCounter: harness.fakeSearchCounter,
                searchPreviousBtn: harness.fakeSearchPreviousButton,
                searchNextBtn: harness.fakeSearchNextButton,
            };
        }
        mock.module("../../app/dom.ts", createFakeDomModule);
        harness.searchControls = await import("./searchControls.ts");
        return harness;
    }
}

async function assertUpdateSearchControlsHidesAllControlsWhenSearchTextIsEmpty() {
    // Scenario: no search text, so clear, counter, previous and next are hidden.
    const harness = await SearchControlsTestHarness.getInstance();
    harness.fakeSearchInput.value = "";
    harness.searchControls!.updateSearchControls(0, 0);
    assert.equal(harness.fakeSearchClearButton.hidden, true);
    assert.equal(harness.fakeSearchCounter.hidden, true);
    assert.equal(harness.fakeSearchPreviousButton.hidden, true);
    assert.equal(harness.fakeSearchNextButton.hidden, true);
}

async function assertUpdateSearchControlsShowsCounterAndClearButHidesArrowsForOneMatch() {
    // Scenario: search text and one match, so previous and next stay hidden.
    const harness = await SearchControlsTestHarness.getInstance();
    harness.fakeSearchInput.value = "abc";
    harness.searchControls!.updateSearchControls(1, 0);
    assert.equal(harness.fakeSearchClearButton.hidden, false);
    assert.equal(harness.fakeSearchCounter.hidden, false);
    assert.equal(harness.fakeSearchPreviousButton.hidden, true);
    assert.equal(harness.fakeSearchNextButton.hidden, true);
    assert.equal(harness.fakeSearchCounter.textContent, "1 / 1");
}

async function assertUpdateSearchControlsShowsArrowsForSeveralMatches() {
    // Scenario: search text and three matches at index 1, so counter reads 2 / 3.
    const harness = await SearchControlsTestHarness.getInstance();
    harness.fakeSearchInput.value = "abc";
    harness.searchControls!.updateSearchControls(3, 1);
    assert.equal(harness.fakeSearchPreviousButton.hidden, false);
    assert.equal(harness.fakeSearchNextButton.hidden, false);
    assert.equal(harness.fakeSearchCounter.textContent, "2 / 3");
}

async function assertUpdateSearchControlsShowsZeroOfZeroWhenThereAreNoMatches() {
    // Scenario: search text but no matches, so counter reads 0 / 0.
    const harness = await SearchControlsTestHarness.getInstance();
    harness.fakeSearchInput.value = "abc";
    harness.searchControls!.updateSearchControls(0, 5);
    assert.equal(harness.fakeSearchCounter.textContent, "0 / 0");
}

function main() {
    test("test_updateSearchControls_hides_all_controls_when_search_text_is_empty", assertUpdateSearchControlsHidesAllControlsWhenSearchTextIsEmpty);
    test("test_updateSearchControls_shows_counter_and_clear_but_hides_arrows_for_one_match", assertUpdateSearchControlsShowsCounterAndClearButHidesArrowsForOneMatch);
    test("test_updateSearchControls_shows_arrows_for_several_matches", assertUpdateSearchControlsShowsArrowsForSeveralMatches);
    test("test_updateSearchControls_shows_zero_of_zero_when_there_are_no_matches", assertUpdateSearchControlsShowsZeroOfZeroWhenThereAreNoMatches);
}

if (import.meta.main) {
    main();
}
