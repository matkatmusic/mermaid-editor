import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { getDiagramsDir, getEditorDir, getLastOpenedFile, getViewerBundlePath } from "./serverPaths.ts";

function assertEditorDirIsTheFolderOfServerPaths() {
    // Scenario: the editor folder is the folder that holds server-paths.ts.
    assert.equal(getEditorDir(), import.meta.dirname);
}
test("test_getEditorDir_is_the_folder_of_server_paths", assertEditorDirIsTheFolderOfServerPaths);

function assertDiagramsDirUsesEnvironmentVariableOrDefaultFolder() {
    // Scenario: DIAGRAMS_DIR in the environment wins; otherwise the default folder is used.
    assert.equal(getDiagramsDir(), process.env.DIAGRAMS_DIR ?? resolve(getEditorDir(), "..", "..", "..", "diagrams"));
}
test("test_getDiagramsDir_uses_environment_variable_or_diagrams_folder_three_levels_above_editor", assertDiagramsDirUsesEnvironmentVariableOrDefaultFolder);

function assertLastOpenedFileUsesEnvironmentVariableOrDefaultFile() {
    // Scenario: LAST_OPENED_FILE in the environment wins; otherwise the default file is used.
    assert.equal(getLastOpenedFile(), process.env.LAST_OPENED_FILE ?? resolve(getEditorDir(), "..", "..", ".last-opened.json"));
}
test("test_getLastOpenedFile_uses_environment_variable_or_dot_last_opened_two_levels_above_editor", assertLastOpenedFileUsesEnvironmentVariableOrDefaultFile);

function assertViewerBundlePathUsesEnvironmentVariableOrDefaultFile() {
    // Scenario: VIEWER_BUNDLE_PATH in the environment wins; otherwise viewer.js in the editor folder is used.
    assert.equal(getViewerBundlePath(), process.env.VIEWER_BUNDLE_PATH ?? resolve(getEditorDir(), "viewer.js"));
}
test("test_getViewerBundlePath_uses_environment_variable_or_viewer_js_in_editor_folder", assertViewerBundlePathUsesEnvironmentVariableOrDefaultFile);
