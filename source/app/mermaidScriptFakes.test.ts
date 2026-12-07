import { test } from "node:test";
import assert from "node:assert/strict";
import { getFakeLibrarySource, getReplacementSettings, loadPatchedFakeLibrary } from "./mermaidScriptFakes.ts";

function assertFakeLibrarySourceHoldsTheSettingsReaderOnce() {
    // Scenario: the fake library source holds the real reader text exactly once.  Step: get the fake library source.
    const librarySource = getFakeLibrarySource();
    // Step: split the source on the reader text.
    const parts = librarySource.split('()=>Kh({},Lne),"getConfig"');
    // Step: one reader gives two parts.
    assert.equal(parts.length, 2);
}

function assertFakeLibrarySourceReturnsAnObject() {
    // Scenario: the fake library source runs as a function body and returns the library.  Step: run the source as a function body.
    const library = new Function(getFakeLibrarySource())();
    // Step: the library has the read, replace and count functions.
    assert.deepEqual(Object.keys(library).sort(), ["countDeepCopies", "read", "replace"]);
}

function assertFakeLibrarySourceIsTheSameOnEachCall() {
    // Scenario: two calls give the same text.  Step: get the source twice.
    const firstSource = getFakeLibrarySource();
    const secondSource = getFakeLibrarySource();
    // Step: the texts are equal.
    assert.equal(firstSource, secondSource);
}

function assertPatchedLibraryReadsDefaultSettings() {
    // Scenario: a new patched library reads the default live settings.  Step: load the patched library.
    const library = loadPatchedFakeLibrary();
    // Step: the first read gives the default settings.
    assert.deepEqual(library.read(), { theme: "default", flowchart: { padding: 8, deep: { level: 1 } }, secure: ["a"] });
}

function assertPatchedLibraryStartsWithZeroDeepCopies() {
    // Scenario: a new patched library has made no deep copy.  Step: load the patched library.
    const library = loadPatchedFakeLibrary();
    // Step: the copy count is zero.
    assert.equal(library.countDeepCopies(), 0);
}

function assertPatchedLibrariesDoNotShareState() {
    // Scenario: replacing the settings of one library does not change another library.  Step: load two patched libraries.
    const firstLibrary = loadPatchedFakeLibrary();
    const secondLibrary = loadPatchedFakeLibrary();
    // Step: replace the settings of the first library.
    firstLibrary.replace(getReplacementSettings());
    // Step: the second library still reads the default theme.
    assert.equal(secondLibrary.read().theme, "default");
}

function assertReplacementSettingsHaveTheReplacementValues() {
    // Scenario: the replacement settings differ from the default settings.  Step: get the replacement settings.
    const replacementSettings = getReplacementSettings();
    // Step: the values are the replacement values.
    assert.deepEqual(replacementSettings, { theme: "dark", flowchart: { padding: 1, deep: { level: 2 } }, secure: ["z"] });
}

function assertReplacementSettingsAreANewObjectOnEachCall() {
    // Scenario: two calls give two objects, so a write to one does not change the other.  Step: get the settings twice.
    const firstSettings = getReplacementSettings();
    const secondSettings = getReplacementSettings();
    // Step: write to the first object.
    firstSettings.secure.push("added");
    // Step: the second object has no added item.
    assert.deepEqual(secondSettings.secure, ["z"]);
}

test("test_getFakeLibrarySource_holds_the_settings_reader_once", assertFakeLibrarySourceHoldsTheSettingsReaderOnce);
test("test_getFakeLibrarySource_runs_and_returns_a_library", assertFakeLibrarySourceReturnsAnObject);
test("test_getFakeLibrarySource_is_the_same_on_each_call", assertFakeLibrarySourceIsTheSameOnEachCall);
test("test_loadPatchedFakeLibrary_reads_the_default_settings", assertPatchedLibraryReadsDefaultSettings);
test("test_loadPatchedFakeLibrary_starts_with_zero_deep_copies", assertPatchedLibraryStartsWithZeroDeepCopies);
test("test_loadPatchedFakeLibrary_does_not_share_state_between_loads", assertPatchedLibrariesDoNotShareState);
test("test_getReplacementSettings_has_the_replacement_values", assertReplacementSettingsHaveTheReplacementValues);
test("test_getReplacementSettings_returns_a_new_object_on_each_call", assertReplacementSettingsAreANewObjectOnEachCall);
