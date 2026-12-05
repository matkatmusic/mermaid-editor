import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { KeyName, dispatchKeyPress } from "../../real-input.ts";
import { dispatchMouseClickOnSubgraph, loadSubgraphDiagram, clearPageErrorsThenLoadSubgraphDiagram } from "./subgraph-inspector-helpers.ts";

async function assertASelectedSubgraphShowsNoPhonePathAndEscapeShowsThePhoneAgain() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('phoneDiagram')).visibility"), "hidden");
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('phoneDiagram')).visibility"), "visible");
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertEscapeClearsASelectedSubgraph() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    await dispatchKeyPress(KeyName.Escape);
    assert.equal(await executeExpression("document.getElementById('nodeInspector').hidden"), true);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster.editor-selected').length"), 0);
}

async function assertAKeyDoesNothingForASelectedSubgraph(key: Parameters<typeof dispatchKeyPress>[0]) {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    const sourceBefore = await executeExpression("codeBox.value");
    await dispatchKeyPress(key);
    assert.equal(await executeExpression("codeBox.value"), sourceBefore);
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertTheDeleteKeyDoesNothingForASelectedSubgraph() {
    await assertAKeyDoesNothingForASelectedSubgraph(KeyName.Delete);
}

async function assertTheBackspaceKeyDoesNothingForASelectedSubgraph() {
    await assertAKeyDoesNothingForASelectedSubgraph(KeyName.Backspace);
}

function main() {
    registerBrowserHooks(import.meta.url, loadSubgraphDiagram);
    test("test_a_selected_subgraph_shows_no_phone_path_and_escape_shows_the_phone_again", assertASelectedSubgraphShowsNoPhonePathAndEscapeShowsThePhoneAgain);
    test("test_escape_clears_a_selected_subgraph", assertEscapeClearsASelectedSubgraph);
    test(`test_the_${KeyName.Delete}_key_does_nothing_for_a_selected_subgraph`, assertTheDeleteKeyDoesNothingForASelectedSubgraph);
    test(`test_the_${KeyName.Backspace}_key_does_nothing_for_a_selected_subgraph`, assertTheBackspaceKeyDoesNothingForASelectedSubgraph);
}

if (import.meta.main) {
    main();
}
