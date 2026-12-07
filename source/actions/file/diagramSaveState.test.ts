import { test } from "node:test";
import assert from "node:assert/strict";

import { addPendingSave, DiagramSaveState, removePendingSave, setLastSavedDiagramText } from "./diagram-save-state.ts";

function test_set_last_saved_diagram_text_stores_the_given_text() {
    setLastSavedDiagramText("flowchart TD");
    assert.equal(DiagramSaveState.getInstance().lastSavedDiagramText, "flowchart TD");
}
test("test_set_last_saved_diagram_text_stores_the_given_text", test_set_last_saved_diagram_text_stores_the_given_text);

function test_begin_save_adds_one_pending_save_and_one_save_version() {
    const diagramSaveState = DiagramSaveState.getInstance();
    const pendingBefore = diagramSaveState.pendingSaveCount;
    const versionBefore = diagramSaveState.saveVersion;
    addPendingSave();
    assert.equal(diagramSaveState.pendingSaveCount, pendingBefore + 1);
    assert.equal(diagramSaveState.saveVersion, versionBefore + 1);
    removePendingSave();
}
test("test_begin_save_adds_one_pending_save_and_one_save_version", test_begin_save_adds_one_pending_save_and_one_save_version);

function test_end_save_removes_one_pending_save_and_keeps_the_save_version() {
    const diagramSaveState = DiagramSaveState.getInstance();
    addPendingSave();
    const pendingBefore = diagramSaveState.pendingSaveCount;
    const versionBefore = diagramSaveState.saveVersion;
    removePendingSave();
    assert.equal(diagramSaveState.pendingSaveCount, pendingBefore - 1);
    assert.equal(diagramSaveState.saveVersion, versionBefore);
}
test("test_end_save_removes_one_pending_save_and_keeps_the_save_version", test_end_save_removes_one_pending_save_and_keeps_the_save_version);
