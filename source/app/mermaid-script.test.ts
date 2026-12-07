import { test } from "node:test";
import assert from "node:assert/strict";
import { replaceMermaidSettingsReader } from "./mermaid-script.ts";

const SETTINGS_READER = '()=>Kh({},Lne),"getConfig"';

interface FakeSettings {
    theme: string;
    flowchart: { padding: number; deep: { level: number } };
    secure: string[];
}

interface FakeLibrary {
    read: () => FakeSettings;
    replace: (next: FakeSettings) => void;
    countDeepCopies: () => number;
}

function getFakeLibrarySource(): string {
    return `
let Lne = { theme: "default", flowchart: { padding: 8, deep: { level: 1 } }, secure: ["a"] };
let deepCopies = 0;
const Kh = (target, source) => { deepCopies++; return structuredClone(source); };
const i = (fn) => fn;
const ri=i(${SETTINGS_READER});
return { read: ri, replace: (next) => { Lne = next; }, countDeepCopies: () => deepCopies };
`;
}

function loadPatchedFakeLibrary(): FakeLibrary {
    return new Function(replaceMermaidSettingsReader(getFakeLibrarySource()))() as FakeLibrary;
}

function getReplacementSettings(): FakeSettings {
    return { theme: "dark", flowchart: { padding: 1, deep: { level: 2 } }, secure: ["z"] };
}

test("test_replaceMermaidSettingsReader_removes_the_original_reader_text", () => {
    // Scenario: the original deep-copy reader no longer appears in the returned source.
    // Step: patch a source that holds the reader once.
    const patchedSource = replaceMermaidSettingsReader(getFakeLibrarySource());
    // Step: the original reader text is gone.
    assert.equal(patchedSource.includes(SETTINGS_READER), false);
});

test("test_replaceMermaidSettingsReader_keeps_the_text_around_the_reader", () => {
    // Scenario: only the reader changes; the text before and after stays the same.
    // Step: build a source with marker text on both sides of the reader.
    const librarySource = `before-marker;${SETTINGS_READER};after-marker`;
    // Step: patch it.
    const patchedSource = replaceMermaidSettingsReader(librarySource);
    // Step: both markers are still in place around the new reader.
    assert.equal(patchedSource.startsWith("before-marker;"), true);
    assert.equal(patchedSource.endsWith(";after-marker"), true);
});

test("test_replaceMermaidSettingsReader_throws_when_the_reader_is_missing", () => {
    // Scenario: a library source without the reader is an error.
    // Step: patch a source with no reader.
    // Step: the call throws.
    assert.throws(() => replaceMermaidSettingsReader("const nothingToPatch = 1;"));
});

test("test_replaceMermaidSettingsReader_throws_for_an_empty_source", () => {
    // Scenario: an empty source is an error.
    // Step: patch an empty string.
    // Step: the call throws.
    assert.throws(() => replaceMermaidSettingsReader(""));
});

test("test_replaceMermaidSettingsReader_throws_when_the_reader_appears_twice", () => {
    // Scenario: two readers in the source are an error.
    // Step: build a source that holds the reader two times.
    const librarySource = `${SETTINGS_READER};${SETTINGS_READER}`;
    // Step: the call throws.
    assert.throws(() => replaceMermaidSettingsReader(librarySource));
});

test("test_replaceMermaidSettingsReader_makes_one_deep_copy_for_many_reads", () => {
    // Scenario: many reads of unchanged settings cost one deep copy.
    // Step: load the patched fake library.
    const library = loadPatchedFakeLibrary();
    // Step: read the settings three times.
    library.read();
    library.read();
    library.read();
    // Step: the library made only one deep copy.
    assert.equal(library.countDeepCopies(), 1);
});

test("test_replaceMermaidSettingsReader_makes_no_deep_copy_before_the_first_read", () => {
    // Scenario: the deep copy happens at the first read, not at load.
    // Step: load the patched fake library and read nothing.
    const library = loadPatchedFakeLibrary();
    // Step: no deep copy was made.
    assert.equal(library.countDeepCopies(), 0);
});

test("test_replaceMermaidSettingsReader_returns_the_live_settings_values", () => {
    // Scenario: the reader returns the same values as the live settings.
    // Step: load the patched fake library.
    const library = loadPatchedFakeLibrary();
    // Step: read the settings.
    const settings = library.read();
    // Step: the values match the live settings.
    assert.deepEqual(settings, { theme: "default", flowchart: { padding: 8, deep: { level: 1 } }, secure: ["a"] });
});

test("test_replaceMermaidSettingsReader_makes_a_new_deep_copy_after_the_live_settings_change", () => {
    // Scenario: a new live settings object drops the kept copy.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    library.read();
    // Step: replace the live settings with a new object.
    library.replace(getReplacementSettings());
    // Step: read again.
    library.read();
    // Step: the library made a second deep copy.
    assert.equal(library.countDeepCopies(), 2);
});

test("test_replaceMermaidSettingsReader_returns_the_new_values_after_the_live_settings_change", () => {
    // Scenario: after a change, the reader returns the new values.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    library.read();
    // Step: replace the live settings with a new object.
    library.replace(getReplacementSettings());
    // Step: the next read returns the new values.
    assert.deepEqual(library.read(), getReplacementSettings());
});

test("test_replaceMermaidSettingsReader_returns_a_new_object_on_each_read", () => {
    // Scenario: two reads give two different objects.
    // Step: load the library.
    const library = loadPatchedFakeLibrary();
    // Step: read twice.
    const firstSettings = library.read();
    const secondSettings = library.read();
    // Step: the objects are not the same object.
    assert.notEqual(firstSettings, secondSettings);
});

test("test_replaceMermaidSettingsReader_keeps_a_top_level_write_out_of_the_next_read", () => {
    // Scenario: a caller changes a top-level value; the next read does not see it.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new theme into the first result.
    firstSettings.theme = "written-by-caller";
    // Step: the next read still has the old theme.
    assert.equal(library.read().theme, "default");
});

test("test_replaceMermaidSettingsReader_keeps_a_nested_write_out_of_the_next_read", () => {
    // Scenario: a caller changes a nested value; the next read does not see it.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new padding into the nested object of the first result.
    firstSettings.flowchart.padding = 999;
    // Step: the next read still has the old padding.
    assert.equal(library.read().flowchart.padding, 8);
});

test("test_replaceMermaidSettingsReader_keeps_a_two_level_nested_write_out_of_the_next_read", () => {
    // Scenario: a caller changes a value two levels down; the next read does not see it.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new level into the object two levels down.
    firstSettings.flowchart.deep.level = 999;
    // Step: the next read still has the old level.
    assert.equal(library.read().flowchart.deep.level, 1);
});

test("test_replaceMermaidSettingsReader_keeps_an_array_push_out_of_the_next_read", () => {
    // Scenario: a caller adds to an array; the next read does not see it.
    // Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: push a new item into the array of the first result.
    firstSettings.secure.push("added-by-caller");
    // Step: the next read still has the old array.
    assert.deepEqual(library.read().secure, ["a"]);
});
