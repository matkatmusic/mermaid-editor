import { test } from "node:test";
import assert from "node:assert/strict";
import { replaceMermaidSettingsReader } from "./mermaidScript.ts";
import { getSettingsReaderSource, getFakeLibrarySource, loadPatchedFakeLibrary } from "./mermaidScriptFakes.ts";

function assertReaderIsRemoved() {
    // Scenario: the original deep-copy reader no longer appears in the returned source.  Step: patch a source that holds the reader once.
    const patchedSource = replaceMermaidSettingsReader(getFakeLibrarySource());
    // Step: the original reader text is gone.
    assert.equal(patchedSource.includes(getSettingsReaderSource()), false);
}

test("test_replaceMermaidSettingsReader_removes_the_original_reader_text", assertReaderIsRemoved);

function assertTextAroundReaderIsKept() {
    // Scenario: only the reader changes; the text before and after stays the same.  Step: build a source with marker text on both sides of the reader.
    const librarySource = `before-marker;${getSettingsReaderSource()};after-marker`;
    // Step: patch it.
    const patchedSource = replaceMermaidSettingsReader(librarySource);
    // Step: both markers are still in place around the new reader.
    assert.equal(patchedSource.startsWith("before-marker;"), true);
    assert.equal(patchedSource.endsWith(";after-marker"), true);
}

test("test_replaceMermaidSettingsReader_keeps_the_text_around_the_reader", assertTextAroundReaderIsKept);

function replaceReaderInSourceWithNoReader() {
    return replaceMermaidSettingsReader("const nothingToPatch = 1;");
}

function assertMissingReaderThrows() {
    // Scenario: a library source without the reader is an error.  Step: patch a source with no reader.  Step: the call throws.
    assert.throws(replaceReaderInSourceWithNoReader);
}

test("test_replaceMermaidSettingsReader_throws_when_the_reader_is_missing", assertMissingReaderThrows);

function replaceReaderInEmptySource() {
    return replaceMermaidSettingsReader("");
}

function assertEmptySourceThrows() {
    // Scenario: an empty source is an error.  Step: patch an empty string.  Step: the call throws.
    assert.throws(replaceReaderInEmptySource);
}

test("test_replaceMermaidSettingsReader_throws_for_an_empty_source", assertEmptySourceThrows);

function replaceReaderInSourceWithTwoReaders() {
    const librarySource = `${getSettingsReaderSource()};${getSettingsReaderSource()}`;
    return replaceMermaidSettingsReader(librarySource);
}

function assertTwoReadersThrow() {
    // Scenario: two readers in the source are an error.  Step: build a source that holds the reader two times.  Step: the call throws.
    assert.throws(replaceReaderInSourceWithTwoReaders);
}

test("test_replaceMermaidSettingsReader_throws_when_the_reader_appears_twice", assertTwoReadersThrow);

function assertManyReadsMakeOneDeepCopy() {
    // Scenario: many reads of unchanged settings cost one deep copy.  Step: load the patched fake library.
    const library = loadPatchedFakeLibrary();
    // Step: read the settings three times.
    library.read();
    library.read();
    library.read();
    // Step: the library made only one deep copy.
    assert.equal(library.countDeepCopies(), 1);
}

test("test_replaceMermaidSettingsReader_makes_one_deep_copy_for_many_reads", assertManyReadsMakeOneDeepCopy);

function assertNoDeepCopyBeforeFirstRead() {
    // Scenario: the deep copy happens at the first read, not at load.  Step: load the patched fake library and read nothing.
    const library = loadPatchedFakeLibrary();
    // Step: no deep copy was made.
    assert.equal(library.countDeepCopies(), 0);
}

test("test_replaceMermaidSettingsReader_makes_no_deep_copy_before_the_first_read", assertNoDeepCopyBeforeFirstRead);

function assertReaderReturnsLiveSettingsValues() {
    // Scenario: the reader returns the same values as the live settings.  Step: load the patched fake library.
    const library = loadPatchedFakeLibrary();
    // Step: read the settings.
    const settings = library.read();
    // Step: the values match the live settings.
    assert.deepEqual(settings, { theme: "default", flowchart: { padding: 8, deep: { level: 1 } }, secure: ["a"] });
}

test("test_replaceMermaidSettingsReader_returns_the_live_settings_values", assertReaderReturnsLiveSettingsValues);
