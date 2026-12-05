import { test, mock } from "bun:test";
import assert from "node:assert/strict";

const fakeSearchInput = { value: "" };
const fakeSearchClearButton = { hidden: false };
const fakeSearchCounter = { hidden: false, textContent: "" };
const fakeSearchPreviousButton = { hidden: false };
const fakeSearchNextButton = { hidden: false };

mock.module("../../app/dom.ts", () => ({
    searchInput: fakeSearchInput,
    searchClearBtn: fakeSearchClearButton,
    searchCounter: fakeSearchCounter,
    searchPreviousBtn: fakeSearchPreviousButton,
    searchNextBtn: fakeSearchNextButton,
}));

const searchControls = await import("./search-controls.ts");

test("test_updateSearchControls_hides_all_controls_when_search_text_is_empty", () => {
    // Scenario: no search text, so clear, counter, previous and next are hidden.
    fakeSearchInput.value = "";
    searchControls.updateSearchControls(0, 0);
    assert.equal(fakeSearchClearButton.hidden, true);
    assert.equal(fakeSearchCounter.hidden, true);
    assert.equal(fakeSearchPreviousButton.hidden, true);
    assert.equal(fakeSearchNextButton.hidden, true);
});

test("test_updateSearchControls_shows_counter_and_clear_but_hides_arrows_for_one_match", () => {
    // Scenario: search text and one match, so previous and next stay hidden.
    fakeSearchInput.value = "abc";
    searchControls.updateSearchControls(1, 0);
    assert.equal(fakeSearchClearButton.hidden, false);
    assert.equal(fakeSearchCounter.hidden, false);
    assert.equal(fakeSearchPreviousButton.hidden, true);
    assert.equal(fakeSearchNextButton.hidden, true);
    assert.equal(fakeSearchCounter.textContent, "1 / 1");
});

test("test_updateSearchControls_shows_arrows_for_several_matches", () => {
    // Scenario: search text and three matches at index 1, so counter reads 2 / 3.
    fakeSearchInput.value = "abc";
    searchControls.updateSearchControls(3, 1);
    assert.equal(fakeSearchPreviousButton.hidden, false);
    assert.equal(fakeSearchNextButton.hidden, false);
    assert.equal(fakeSearchCounter.textContent, "2 / 3");
});

test("test_updateSearchControls_shows_zero_of_zero_when_there_are_no_matches", () => {
    // Scenario: search text but no matches, so counter reads 0 / 0.
    fakeSearchInput.value = "abc";
    searchControls.updateSearchControls(0, 5);
    assert.equal(fakeSearchCounter.textContent, "0 / 0");
});
