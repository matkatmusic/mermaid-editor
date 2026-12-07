import { test } from "node:test";
import assert from "node:assert/strict";
import { getReplacementSettings, loadPatchedFakeLibrary } from "./mermaidScriptFakes.ts";

function assertReplacedSettingsMakeNewDeepCopy() {
    // Scenario: a new live settings object drops the kept copy.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    library.read();
    // Step: replace the live settings with a new object.
    library.replace(getReplacementSettings());
    // Step: read again.
    library.read();
    // Step: the library made a second deep copy.
    assert.equal(library.countDeepCopies(), 2);
}

function assertReplacedSettingsReturnNewValues() {
    // Scenario: after a change, the reader returns the new values.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    library.read();
    // Step: replace the live settings with a new object.
    library.replace(getReplacementSettings());
    // Step: the next read returns the new values.
    assert.deepEqual(library.read(), getReplacementSettings());
}

function assertEachReadReturnsNewObject() {
    // Scenario: two reads give two different objects.  Step: load the library.
    const library = loadPatchedFakeLibrary();
    // Step: read twice.
    const firstSettings = library.read();
    const secondSettings = library.read();
    // Step: the objects are not the same object.
    assert.notEqual(firstSettings, secondSettings);
}

function assertTopLevelWriteStaysOutOfNextRead() {
    // Scenario: a caller changes a top-level value; the next read does not see it.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new theme into the first result.
    firstSettings.theme = "written-by-caller";
    // Step: the next read still has the old theme.
    assert.equal(library.read().theme, "default");
}

function assertNestedWriteStaysOutOfNextRead() {
    // Scenario: a caller changes a nested value; the next read does not see it.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new padding into the nested object of the first result.
    firstSettings.flowchart.padding = 999;
    // Step: the next read still has the old padding.
    assert.equal(library.read().flowchart.padding, 8);
}

function assertTwoLevelNestedWriteStaysOutOfNextRead() {
    // Scenario: a caller changes a value two levels down; the next read does not see it.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: write a new level into the object two levels down.
    firstSettings.flowchart.deep.level = 999;
    // Step: the next read still has the old level.
    assert.equal(library.read().flowchart.deep.level, 1);
}

function assertArrayPushStaysOutOfNextRead() {
    // Scenario: a caller adds to an array; the next read does not see it.  Step: load the library and read once.
    const library = loadPatchedFakeLibrary();
    const firstSettings = library.read();
    // Step: push a new item into the array of the first result.
    firstSettings.secure.push("added-by-caller");
    // Step: the next read still has the old array.
    assert.deepEqual(library.read().secure, ["a"]);
}

test("test_replaceMermaidSettingsReader_makes_a_new_deep_copy_after_the_live_settings_change", assertReplacedSettingsMakeNewDeepCopy);
test("test_replaceMermaidSettingsReader_returns_the_new_values_after_the_live_settings_change", assertReplacedSettingsReturnNewValues);
test("test_replaceMermaidSettingsReader_returns_a_new_object_on_each_read", assertEachReadReturnsNewObject);
test("test_replaceMermaidSettingsReader_keeps_a_top_level_write_out_of_the_next_read", assertTopLevelWriteStaysOutOfNextRead);
test("test_replaceMermaidSettingsReader_keeps_a_nested_write_out_of_the_next_read", assertNestedWriteStaysOutOfNextRead);
test("test_replaceMermaidSettingsReader_keeps_a_two_level_nested_write_out_of_the_next_read", assertTwoLevelNestedWriteStaysOutOfNextRead);
test("test_replaceMermaidSettingsReader_keeps_an_array_push_out_of_the_next_read", assertArrayPushStaysOutOfNextRead);
