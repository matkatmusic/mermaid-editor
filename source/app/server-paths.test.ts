import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { DIAGRAMS_DIR, EDITOR_DIR, LAST_OPENED_FILE, VIEWER_BUNDLE_PATH } from "./server-paths.ts";

function test_EDITOR_DIR_is_the_folder_of_server_paths() {
    // Scenario: the editor folder is the folder that holds server-paths.ts.
    assert.equal(EDITOR_DIR, import.meta.dirname);
}
test("test_EDITOR_DIR_is_the_folder_of_server_paths", test_EDITOR_DIR_is_the_folder_of_server_paths);

function test_DIAGRAMS_DIR_uses_environment_variable_or_diagrams_folder_three_levels_above_editor() {
    // Scenario: DIAGRAMS_DIR in the environment wins; otherwise the default folder is used.
    assert.equal(DIAGRAMS_DIR, process.env.DIAGRAMS_DIR ?? resolve(EDITOR_DIR, "..", "..", "..", "diagrams"));
}
test("test_DIAGRAMS_DIR_uses_environment_variable_or_diagrams_folder_three_levels_above_editor", test_DIAGRAMS_DIR_uses_environment_variable_or_diagrams_folder_three_levels_above_editor);

function test_LAST_OPENED_FILE_uses_environment_variable_or_dot_last_opened_two_levels_above_editor() {
    // Scenario: LAST_OPENED_FILE in the environment wins; otherwise the default file is used.
    assert.equal(LAST_OPENED_FILE, process.env.LAST_OPENED_FILE ?? resolve(EDITOR_DIR, "..", "..", ".last-opened.json"));
}
test("test_LAST_OPENED_FILE_uses_environment_variable_or_dot_last_opened_two_levels_above_editor", test_LAST_OPENED_FILE_uses_environment_variable_or_dot_last_opened_two_levels_above_editor);

function test_VIEWER_BUNDLE_PATH_uses_environment_variable_or_viewer_js_in_editor_folder() {
    // Scenario: VIEWER_BUNDLE_PATH in the environment wins; otherwise viewer.js in the editor folder is used.
    assert.equal(VIEWER_BUNDLE_PATH, process.env.VIEWER_BUNDLE_PATH ?? resolve(EDITOR_DIR, "viewer.js"));
}
test("test_VIEWER_BUNDLE_PATH_uses_environment_variable_or_viewer_js_in_editor_folder", test_VIEWER_BUNDLE_PATH_uses_environment_variable_or_viewer_js_in_editor_folder);
