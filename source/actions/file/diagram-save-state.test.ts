import { test } from "node:test";
import assert from "node:assert/strict";

import { addPendingSave, removePendingSave,lastSavedDiagramText, pendingSaveCount, saveVersion, setLastSavedDiagramText } from "./diagram-save-state.ts";

test("test_set_last_saved_diagram_text_stores_the_given_text", () => {
    setLastSavedDiagramText("flowchart TD");
    assert.equal(lastSavedDiagramText, "flowchart TD");
});

test("test_begin_save_adds_one_pending_save_and_one_save_version", () => {
    const pendingBefore = pendingSaveCount;
    const versionBefore = saveVersion;
    addPendingSave();
    assert.equal(pendingSaveCount, pendingBefore + 1);
    assert.equal(saveVersion, versionBefore + 1);
    removePendingSave();
});

test("test_end_save_removes_one_pending_save_and_keeps_the_save_version", () => {
    addPendingSave();
    const pendingBefore = pendingSaveCount;
    const versionBefore = saveVersion;
    removePendingSave();
    assert.equal(pendingSaveCount, pendingBefore - 1);
    assert.equal(saveVersion, versionBefore);
});
