import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { triggerInspectorAction, readInspectorState } from "../../inspectorHelpers.ts";
import { assertNewDecisionHasOneLeadingChoiceInto } from "./insertBeforeAssertions.ts";

async function assertInsertDecisionBeforeRootNodeBecomesNewRoot() {
    await resetEditorFixture();
    // Step: select "Start", which has no predecessor, and insert a Decision & leading choice before it.
    await dispatchNodeClick('B_Start');
    await triggerInspectorAction('insert-decision-before');
    const source = await executeExpression<string>('codeBox.value');
    assertNewDecisionHasOneLeadingChoiceInto(source, 'B_Start');
    // Step: "Start" still exists (a new Decision became the root instead), so it stays selected.
    // assert.equal((await readInspectorState()).hidden, true);
    assert.equal((await readInspectorState()).hidden, false);
    await assertEditorSourceIsSavedAndValid();
}

function registerInsertBeforeDecisionRootTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_insert_decision_before_a_root_node_becomes_the_new_root', assertInsertDecisionBeforeRootNodeBecomesNewRoot);
}

describe("insert before decision root", registerInsertBeforeDecisionRootTests);
