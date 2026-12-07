import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { triggerInspectorAction, readInspectorState } from "../../inspectorHelpers.ts";

function parseRemovalPreviewState(json: string) {
    return JSON.parse(json) as { previewHidden: boolean; actionsHidden: boolean };
}

async function assertRemoveOnDecisionOpensReplacementPathPreview() {
    // Step: Remove on a Decision enters the replacement-path preview instead of committing immediately.
    await resetEditorFixture();
    await dispatchNodeClick('Q_Q1');
    await triggerInspectorAction('remove');
    // const preview = await executeExpression(`JSON.stringify({
    // })`).then(JSON.parse);
    const preview = await executeExpression<string>(`JSON.stringify({
    previewHidden: document.getElementById('nodeInspectorRemovalPreview').hidden,
    actionsHidden: document.getElementById('nodeInspectorActions').hidden,
  })`).then(parseRemovalPreviewState);
    assert.equal(preview.previewHidden, false);
    assert.equal(preview.actionsHidden, true);
    await executeExpression("document.getElementById('cancelRemoveQuestionBtn').click()");
    assert.equal((await readInspectorState()).hidden, true);
}

function registerInspectorActionRemovalPreviewTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_inspector_remove_on_decision_opens_replacement_path_preview', assertRemoveOnDecisionOpensReplacementPathPreview);
}

describe("inspector actions removal preview", registerInspectorActionRemovalPreviewTests);
